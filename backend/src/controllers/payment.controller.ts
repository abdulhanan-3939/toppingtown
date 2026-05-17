import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

function generateInvoiceNumber(): string {
  const now = new Date();
  return `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(Math.random() * 9000) + 1000}`;
}

export async function processPayment(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { orderId, method, amount, reference, splitDetails } = req.body;
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { include: { menuItem: true } }, customer: true, table: true } });
    if (!order) return next(createError('Order not found', 404));
    if (order.isPaid) return next(createError('Order already paid', 400));

    const change = amount - order.total;
    const invoiceNumber = generateInvoiceNumber();

    const payment = await prisma.$transaction(async (tx) => {
      const pay = await tx.payment.create({
        data: { orderId, method, amount, change: Math.max(0, change), reference, splitDetails, invoiceNumber },
      });
      await tx.order.update({ where: { id: orderId }, data: { isPaid: true, status: 'COMPLETED', completedAt: new Date() } });
      if (order.tableId) {
        await tx.restaurantTable.update({ where: { id: order.tableId }, data: { status: 'AVAILABLE' } });
      }
      // Award loyalty points (1 point per 10 Rs)
      if (order.customerId) {
        const points = Math.floor(order.total / 10);
        const loyalty = await tx.loyaltyAccount.findUnique({ where: { customerId: order.customerId } });
        if (loyalty) {
          const newTotal = loyalty.totalPoints + points;
          const tier = newTotal >= 5000 ? 'PLATINUM' : newTotal >= 2000 ? 'GOLD' : newTotal >= 500 ? 'SILVER' : 'BRONZE';
          await tx.loyaltyAccount.update({ where: { customerId: order.customerId }, data: { totalPoints: newTotal, totalSpent: { increment: order.total }, tier } });
          await tx.loyaltyTransaction.create({ data: { loyaltyAccountId: loyalty.id, points, type: 'EARNED', description: `Order ${order.orderNumber}`, orderId } });
        }
      }
      return pay;
    });

    // Generate PDF invoice
    const pdfPath = await generatePDFInvoice(order, payment, invoiceNumber);
    await prisma.payment.update({ where: { id: payment.id }, data: { pdfPath } });

    res.json({ success: true, data: { payment, pdfPath: `/uploads/invoices/${path.basename(pdfPath)}` } });
  } catch (err) { next(err); }
}

async function generatePDFInvoice(order: any, payment: any, invoiceNumber: string): Promise<string> {
  const dir = path.join('uploads', 'invoices');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${invoiceNumber}.pdf`);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [300, 600], margin: 20 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Header
    doc.rect(0, 0, 300, 80).fill('#1E3A8A');
    doc.fillColor('#FBBF24').fontSize(20).font('Helvetica-Bold').text('TOPPING TOWN', 20, 20, { align: 'center' });
    doc.fillColor('#FFFFFF').fontSize(8).text('Premium Pizza Experience', 20, 45, { align: 'center' });
    doc.fillColor('#FFFFFF').fontSize(7).text(process.env.RESTAURANT_ADDRESS || '123 Pizza Street, Food City', 20, 58, { align: 'center' });

    // Invoice info
    doc.fillColor('#0A1F44').fontSize(9).font('Helvetica-Bold').text(`Invoice: ${invoiceNumber}`, 20, 95);
    doc.text(`Order: ${order.orderNumber}`, 20, 108);
    doc.font('Helvetica').text(`Date: ${new Date().toLocaleString()}`, 20, 121);
    doc.text(`Type: ${order.type.replace('_', ' ')}`, 20, 134);
    if (order.table) doc.text(`Table: ${order.table.name}`, 20, 147);
    if (order.customer) doc.text(`Customer: ${order.customer.name}`, 20, 160);

    // Divider
    doc.moveTo(20, 175).lineTo(280, 175).stroke('#1E3A8A');

    // Items
    let y = 185;
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#0A1F44');
    doc.text('Item', 20, y); doc.text('Qty', 180, y); doc.text('Price', 220, y, { width: 60, align: 'right' });
    y += 14;
    doc.moveTo(20, y).lineTo(280, y).stroke('#FBBF24');
    y += 6;

    doc.font('Helvetica').fillColor('#333333');
    for (const item of order.items) {
      doc.text(item.menuItem.name, 20, y, { width: 155 });
      doc.text(String(item.quantity), 180, y);
      doc.text(`Rs.${item.totalPrice.toFixed(0)}`, 220, y, { width: 60, align: 'right' });
      y += 14;
    }

    // Totals
    doc.moveTo(20, y).lineTo(280, y).stroke('#1E3A8A');
    y += 8;
    doc.text(`Subtotal:`, 140, y); doc.text(`Rs.${order.subtotal.toFixed(0)}`, 220, y, { width: 60, align: 'right' }); y += 13;
    if (order.discount > 0) { doc.text(`Discount:`, 140, y); doc.text(`-Rs.${order.discount.toFixed(0)}`, 220, y, { width: 60, align: 'right' }); y += 13; }
    doc.text(`Tax (17%):`, 140, y); doc.text(`Rs.${order.tax.toFixed(0)}`, 220, y, { width: 60, align: 'right' }); y += 13;
    doc.rect(130, y - 3, 155, 18).fill('#1E3A8A');
    doc.fillColor('#FBBF24').font('Helvetica-Bold').text('TOTAL:', 140, y + 1); doc.text(`Rs.${order.total.toFixed(0)}`, 220, y + 1, { width: 60, align: 'right' });
    y += 22;
    doc.fillColor('#333333').font('Helvetica').fontSize(8);
    doc.text(`Payment: ${payment.method}`, 20, y); y += 13;
    if (payment.change > 0) { doc.text(`Change: Rs.${payment.change.toFixed(0)}`, 20, y); y += 13; }

    // Footer
    y += 10;
    doc.moveTo(20, y).lineTo(280, y).stroke('#FBBF24');
    y += 8;
    doc.fillColor('#1E3A8A').font('Helvetica-Bold').fontSize(9).text('Thank you for choosing Topping Town!', 20, y, { align: 'center' });
    y += 14;
    doc.fillColor('#666666').font('Helvetica').fontSize(7).text(process.env.RESTAURANT_PHONE || '+92-300-0000000', 20, y, { align: 'center' });

    doc.end();
    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
}

export async function getInvoice(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
    if (!payment?.pdfPath) return next(createError('Invoice not found', 404));
    res.download(payment.pdfPath);
  } catch (err) { next(err); }
}
