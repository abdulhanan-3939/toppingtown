import { PrismaClient, UserRole, TableStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Topping Town database...');

  // ── Staff ──────────────────────────────────────────────────────────────────
  const password = await bcrypt.hash('Password123!', 12);

  const staffData = [
    { name: 'Super Admin', email: 'admin@toppingtown.com', role: 'SUPER_ADMIN' as UserRole },
    { name: 'Ali Manager', email: 'manager@toppingtown.com', role: 'MANAGER' as UserRole },
    { name: 'Sara Cashier', email: 'cashier@toppingtown.com', role: 'CASHIER' as UserRole },
    { name: 'Zain Waiter', email: 'waiter@toppingtown.com', role: 'WAITER' as UserRole },
    { name: 'Chef Hassan', email: 'chef@toppingtown.com', role: 'CHEF' as UserRole },
    { name: 'Rider Usman', email: 'rider@toppingtown.com', role: 'DELIVERY_RIDER' as UserRole },
  ];

  for (const s of staffData) {
    await prisma.user.upsert({
      where: { email: s.email },
      // Always update the password hash so re-seeding resets it correctly
      update: { passwordHash: password },
      create: { ...s, passwordHash: password, phone: `+923${Math.floor(100000000 + Math.random() * 900000000)}` },
    });
  }
  console.log('✅ Staff created');

  // ── Menu Categories ────────────────────────────────────────────────────────
  const categories = [
    { name: 'Signature Pizzas', icon: '⭐', color: '#1E3A8A', sortOrder: 1 },
    { name: 'Stuffed Crust Pizzas', icon: '🍕', color: '#7C3AED', sortOrder: 2 },
    { name: 'Regular Pizzas', icon: '🔴', color: '#DC2626', sortOrder: 3 },
    { name: 'Deals Colony', icon: '🤝', color: '#059669', sortOrder: 4 },
    { name: 'Wings', icon: '🍗', color: '#D97706', sortOrder: 5 },
    { name: 'Pasta', icon: '🍝', color: '#9333EA', sortOrder: 6 },
    { name: 'Fries', icon: '🍟', color: '#FBBF24', sortOrder: 7 },
    { name: 'Potato Perfection', icon: '🥔', color: '#F59E0B', sortOrder: 8 },
    { name: 'Pizza Sandwiches', icon: '🥪', color: '#EF4444', sortOrder: 9 },
    { name: 'Spin Rolls', icon: '🌯', color: '#10B981', sortOrder: 10 },
    { name: 'Chilled Drinks', icon: '🥤', color: '#06B6D4', sortOrder: 11 },
  ];

  const createdCategories: Record<string, string> = {};
  for (const cat of categories) {
    const c = await prisma.menuCategory.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    createdCategories[cat.name] = c.id;
  }
  console.log('✅ Categories created');

  // ── Menu Items ─────────────────────────────────────────────────────────────
  const menuItems = [
    // Signature Pizzas
    { name: 'BBQ Chicken Supreme', description: 'Smoky BBQ sauce, grilled chicken, bell peppers, onions, mozzarella', price: 1299, category: 'Signature Pizzas', isFeatured: true, isCustomizable: true, preparationTime: 18 },
    { name: 'Topping Town Special', description: 'Our signature blend — pepperoni, chicken tikka, mushrooms, olives, premium cheese', price: 1499, category: 'Signature Pizzas', isFeatured: true, isCustomizable: true, preparationTime: 20 },
    { name: 'Chicken Tikka Masala', description: 'Desi tikka sauce, marinated chicken, green chillies, coriander, mozzarella', price: 1199, category: 'Signature Pizzas', isCustomizable: true, preparationTime: 18 },
    { name: 'Beef Pepperoni Feast', description: 'Double pepperoni, tomato sauce, mozzarella, oregano', price: 1349, category: 'Signature Pizzas', isCustomizable: true, preparationTime: 16 },
    { name: 'Veggie Garden Delight', description: 'Fresh vegetables, tomato, bell peppers, mushrooms, spinach, mozzarella', price: 999, category: 'Signature Pizzas', isCustomizable: true, preparationTime: 15 },
    { name: 'Smoky Chipotle Chicken', description: 'Chipotle sauce, grilled chicken, jalapenos, corn, red onion', price: 1349, category: 'Signature Pizzas', isFeatured: true, preparationTime: 18 },

    // Stuffed Crust Pizzas
    { name: 'Stuffed Crust BBQ Blast', description: 'Cheese-stuffed golden crust, BBQ chicken, caramelized onions', price: 1599, category: 'Stuffed Crust Pizzas', isFeatured: true, preparationTime: 22 },
    { name: 'Stuffed Crust Pepperoni', description: 'Cheese-stuffed crust, double pepperoni, tomato sauce', price: 1499, category: 'Stuffed Crust Pizzas', preparationTime: 22 },
    { name: 'Stuffed Crust Chicken Tikka', description: 'Cheese-stuffed crust, tikka chicken, desi spices', price: 1549, category: 'Stuffed Crust Pizzas', preparationTime: 22 },
    { name: 'Stuffed Crust Veggie', description: 'Cheese-stuffed crust, fresh vegetables medley', price: 1349, category: 'Stuffed Crust Pizzas', preparationTime: 20 },

    // Regular Pizzas
    { name: 'Classic Margherita', description: 'Tomato sauce, fresh mozzarella, basil', price: 699, category: 'Regular Pizzas', preparationTime: 12 },
    { name: 'Chicken & Mushroom', description: 'Grilled chicken, mushrooms, white sauce, mozzarella', price: 849, category: 'Regular Pizzas', preparationTime: 14 },
    { name: 'Spicy Beef', description: 'Spicy beef mince, onions, green chillies, tomato sauce', price: 849, category: 'Regular Pizzas', preparationTime: 14 },
    { name: 'Hawaiian Delight', description: 'Chicken ham, pineapple, mozzarella, tomato sauce', price: 799, category: 'Regular Pizzas', preparationTime: 12 },
    { name: 'Four Cheese', description: 'Mozzarella, cheddar, parmesan, gouda on white sauce', price: 899, category: 'Regular Pizzas', preparationTime: 14 },

    // Deals Colony
    { name: 'Family Deal 1', description: '1 Large Signature Pizza + 8 Wings + 1.5L Drink + Fries', price: 2499, category: 'Deals Colony', isFeatured: true, preparationTime: 25 },
    { name: 'Family Deal 2', description: '2 Medium Pizzas + 6 Wings + 2x Drinks', price: 2199, category: 'Deals Colony', isFeatured: true, preparationTime: 25 },
    { name: 'Student Deal', description: '1 Personal Pizza + 4 Wings + 1 Drink', price: 899, category: 'Deals Colony', preparationTime: 15 },
    { name: 'Couple Deal', description: '1 Large Pizza + 4 Wings + 2 Drinks + Garlic Bread', price: 1799, category: 'Deals Colony', preparationTime: 20 },
    { name: 'Party Deal', description: '3 Large Pizzas + 16 Wings + 2x 1.5L Drinks + 2 Fries', price: 4999, category: 'Deals Colony', preparationTime: 35 },

    // Wings
    { name: 'BBQ Wings (6 pcs)', description: 'Crispy chicken wings tossed in smoky BBQ sauce', price: 649, category: 'Wings', preparationTime: 15 },
    { name: 'Buffalo Wings (6 pcs)', description: 'Spicy buffalo sauce, celery sticks, ranch dip', price: 699, category: 'Wings', preparationTime: 15 },
    { name: 'Honey Garlic Wings (6 pcs)', description: 'Sweet honey garlic glaze, sesame seeds', price: 699, category: 'Wings', preparationTime: 15 },
    { name: 'Plain Crispy Wings (6 pcs)', description: 'Golden crispy wings with dipping sauce', price: 599, category: 'Wings', preparationTime: 12 },
    { name: 'BBQ Wings (12 pcs)', description: 'Dozen crispy BBQ wings — great for sharing', price: 1199, category: 'Wings', preparationTime: 18 },

    // Pasta
    { name: 'Chicken Alfredo', description: 'Creamy alfredo sauce, grilled chicken, fettuccine, parmesan', price: 799, category: 'Pasta', preparationTime: 15 },
    { name: 'Arabiata Penne', description: 'Spicy tomato arabiata, penne, fresh herbs', price: 649, category: 'Pasta', preparationTime: 12 },
    { name: 'BBQ Chicken Penne', description: 'BBQ sauce, grilled chicken, bell peppers, penne', price: 799, category: 'Pasta', preparationTime: 15 },
    { name: 'Rose Pasta', description: 'Pink rose sauce, chicken, mushrooms, penne', price: 749, category: 'Pasta', preparationTime: 12 },

    // Fries
    { name: 'Regular Fries', description: 'Golden crispy salted fries', price: 299, category: 'Fries', preparationTime: 8 },
    { name: 'Cheese Fries', description: 'Crispy fries topped with cheddar cheese sauce', price: 399, category: 'Fries', preparationTime: 10 },
    { name: 'Loaded Fries', description: 'Fries with cheese, jalapenos, sour cream, salsa', price: 499, category: 'Fries', preparationTime: 12 },
    { name: 'Spicy Masala Fries', description: 'Fries tossed in our signature spice blend', price: 349, category: 'Fries', preparationTime: 10 },

    // Potato Perfection
    { name: 'Baked Potato', description: 'Fluffy baked potato with sour cream and chives', price: 449, category: 'Potato Perfection', preparationTime: 20 },
    { name: 'Potato Wedges', description: 'Thick-cut seasoned potato wedges with dip', price: 399, category: 'Potato Perfection', preparationTime: 15 },
    { name: 'Potato Skins', description: 'Crispy potato skins with cheese and bacon bits', price: 499, category: 'Potato Perfection', preparationTime: 18 },

    // Pizza Sandwiches
    { name: 'Chicken Pizza Sub', description: 'Toasted sub with pizza sauce, grilled chicken, mozzarella', price: 499, category: 'Pizza Sandwiches', preparationTime: 12 },
    { name: 'Beef Pizza Sandwich', description: 'Toasted bread, beef patty, pizza toppings, cheese', price: 549, category: 'Pizza Sandwiches', preparationTime: 12 },
    { name: 'Veggie Melt', description: 'Grilled vegetables, tomato sauce, mozzarella on toasted bread', price: 449, category: 'Pizza Sandwiches', preparationTime: 10 },

    // Spin Rolls
    { name: 'Chicken Tikka Roll', description: 'Tandoor-style chicken tikka wrapped in soft roll with mint chutney', price: 399, category: 'Spin Rolls', preparationTime: 12 },
    { name: 'BBQ Chicken Roll', description: 'BBQ grilled chicken, coleslaw, lettuce in a soft wrap', price: 399, category: 'Spin Rolls', preparationTime: 12 },
    { name: 'Beef Seekh Roll', description: 'Spicy beef seekh kabab in roll with raita and onions', price: 449, category: 'Spin Rolls', preparationTime: 12 },

    // Chilled Drinks
    { name: 'Coca-Cola 500ml', description: 'Chilled Coca-Cola', price: 120, category: 'Chilled Drinks', preparationTime: 1 },
    { name: '7UP 500ml', description: 'Chilled 7UP lemon-lime', price: 120, category: 'Chilled Drinks', preparationTime: 1 },
    { name: 'Coca-Cola 1.5L', description: 'Family-size Coca-Cola bottle', price: 280, category: 'Chilled Drinks', preparationTime: 1 },
    { name: 'Mango Juice', description: 'Fresh mango blend, chilled', price: 199, category: 'Chilled Drinks', preparationTime: 3 },
    { name: 'Fresh Lemonade', description: 'House-made lemonade with mint', price: 249, category: 'Chilled Drinks', preparationTime: 5 },
    { name: 'Mineral Water', description: 'Chilled mineral water 500ml', price: 80, category: 'Chilled Drinks', preparationTime: 1 },
  ];

  for (const item of menuItems) {
    const { category, ...rest } = item;
    const catId = createdCategories[category];
    if (!catId) continue;
    await prisma.menuItem.upsert({
      where: { name: rest.name } as any,
      update: {},
      create: { ...rest, categoryId: catId },
    }).catch(() => {});
  }
  console.log('✅ Menu items created');

  // ── Tables ─────────────────────────────────────────────────────────────────
  const tables = [
    // Main Hall
    ...Array.from({ length: 10 }, (_, i) => ({ number: i + 1, name: `Table ${i + 1}`, capacity: i < 4 ? 2 : 4, section: 'Main Hall', posX: (i % 5) * 120 + 20, posY: Math.floor(i / 5) * 120 + 20 })),
    // VIP Section
    ...Array.from({ length: 4 }, (_, i) => ({ number: i + 11, name: `VIP ${i + 1}`, capacity: 6, section: 'VIP', posX: (i % 2) * 160 + 20, posY: Math.floor(i / 2) * 140 + 20 })),
    // Outdoor
    ...Array.from({ length: 6 }, (_, i) => ({ number: i + 15, name: `Outdoor ${i + 1}`, capacity: 4, section: 'Outdoor', posX: (i % 3) * 130 + 20, posY: Math.floor(i / 3) * 130 + 20 })),
  ];

  for (const t of tables) {
    await prisma.restaurantTable.upsert({ where: { number: t.number }, update: {}, create: t });
  }
  console.log('✅ Tables created (20)');

  // ── Suppliers ──────────────────────────────────────────────────────────────
  const suppliers = [
    { name: 'Freshco Produce', contactName: 'Ahmed Khan', phone: '+923001234567', email: 'freshco@example.com', address: 'Market Road, Lahore' },
    { name: 'Dairy Supreme', contactName: 'Bilal Hassan', phone: '+923019876543', email: 'dairy@example.com', address: 'Dairy Colony, Karachi' },
    { name: 'Prime Meats', contactName: 'Usman Rana', phone: '+923111234567', email: 'primemeats@example.com', address: 'Meat Market, Rawalpindi' },
    { name: 'Flour Mills Co.', contactName: 'Tariq Ali', phone: '+923201234567', email: 'flour@example.com', address: 'Industrial Zone, Faisalabad' },
  ];
  const supplierIds: string[] = [];
  for (const s of suppliers) {
    const sup = await prisma.supplier.create({ data: s }).catch(async () => {
      return prisma.supplier.findFirst({ where: { name: s.name } });
    });
    if (sup) supplierIds.push(sup.id);
  }
  console.log('✅ Suppliers created');

  // ── Inventory ──────────────────────────────────────────────────────────────
  const inventory = [
    { name: 'Pizza Dough', unit: 'kg', quantity: 50, minStock: 10, costPerUnit: 80, supplierIdx: 3 },
    { name: 'Mozzarella Cheese', unit: 'kg', quantity: 30, minStock: 5, costPerUnit: 950, supplierIdx: 1 },
    { name: 'Cheddar Cheese', unit: 'kg', quantity: 15, minStock: 3, costPerUnit: 850, supplierIdx: 1 },
    { name: 'Tomato Sauce', unit: 'L', quantity: 40, minStock: 8, costPerUnit: 120, supplierIdx: 0 },
    { name: 'BBQ Sauce', unit: 'L', quantity: 20, minStock: 4, costPerUnit: 180, supplierIdx: 0 },
    { name: 'Chicken Breast', unit: 'kg', quantity: 40, minStock: 8, costPerUnit: 650, supplierIdx: 2 },
    { name: 'Beef Mince', unit: 'kg', quantity: 25, minStock: 5, costPerUnit: 700, supplierIdx: 2 },
    { name: 'Pepperoni', unit: 'kg', quantity: 15, minStock: 3, costPerUnit: 1200, supplierIdx: 2 },
    { name: 'Bell Peppers', unit: 'kg', quantity: 20, minStock: 3, costPerUnit: 150, supplierIdx: 0 },
    { name: 'Mushrooms', unit: 'kg', quantity: 15, minStock: 2, costPerUnit: 200, supplierIdx: 0 },
    { name: 'Onions', unit: 'kg', quantity: 30, minStock: 5, costPerUnit: 60, supplierIdx: 0 },
    { name: 'Olives', unit: 'kg', quantity: 8, minStock: 1, costPerUnit: 400, supplierIdx: 0 },
    { name: 'Jalapeños', unit: 'kg', quantity: 5, minStock: 1, costPerUnit: 250, supplierIdx: 0 },
    { name: 'Cooking Oil', unit: 'L', quantity: 50, minStock: 10, costPerUnit: 350, supplierIdx: 0 },
    { name: 'All-Purpose Flour', unit: 'kg', quantity: 100, minStock: 20, costPerUnit: 90, supplierIdx: 3 },
    { name: 'Penne Pasta', unit: 'kg', quantity: 20, minStock: 3, costPerUnit: 180, supplierIdx: 3 },
    { name: 'Fettuccine', unit: 'kg', quantity: 15, minStock: 3, costPerUnit: 200, supplierIdx: 3 },
    { name: 'Potatoes', unit: 'kg', quantity: 40, minStock: 8, costPerUnit: 70, supplierIdx: 0 },
    { name: 'Heavy Cream', unit: 'L', quantity: 20, minStock: 4, costPerUnit: 350, supplierIdx: 1 },
    { name: 'Garlic', unit: 'kg', quantity: 10, minStock: 2, costPerUnit: 180, supplierIdx: 0 },
    { name: 'Fresh Tomatoes', unit: 'kg', quantity: 25, minStock: 5, costPerUnit: 90, supplierIdx: 0 },
    { name: 'Corn', unit: 'kg', quantity: 10, minStock: 2, costPerUnit: 150, supplierIdx: 0 },
    { name: 'Pineapple', unit: 'kg', quantity: 8, minStock: 1, costPerUnit: 200, supplierIdx: 0 },
    { name: 'Salt & Spices', unit: 'kg', quantity: 20, minStock: 3, costPerUnit: 100, supplierIdx: 3 },
    { name: 'Yeast', unit: 'kg', quantity: 5, minStock: 1, costPerUnit: 800, supplierIdx: 3 },
  ];

  for (const item of inventory) {
    const { supplierIdx, ...rest } = item;
    await prisma.inventoryItem.create({ data: { ...rest, supplierId: supplierIds[supplierIdx] || undefined } }).catch(() => {});
  }
  console.log('✅ Inventory created');

  // ── Customers ──────────────────────────────────────────────────────────────
  const customers = [
    { name: 'Ahmed Raza', phone: '03001234567', email: 'ahmed@example.com' },
    { name: 'Fatima Malik', phone: '03019876543', email: 'fatima@example.com' },
    { name: 'Bilal Khan', phone: '03111111111', email: 'bilal@example.com' },
    { name: 'Aisha Siddiqui', phone: '03222222222', email: 'aisha@example.com' },
    { name: 'Omar Farooq', phone: '03333333333', email: 'omar@example.com' },
    { name: 'Zara Ahmed', phone: '03444444444', email: 'zara@example.com' },
    { name: 'Hassan Ali', phone: '03555555555' },
    { name: 'Nadia Hussain', phone: '03666666666' },
    { name: 'Imran Sheikh', phone: '03777777777' },
    { name: 'Sara Baig', phone: '03888888888' },
  ];

  for (const c of customers) {
    const cust = await prisma.customer.upsert({
      where: { phone: c.phone },
      update: {},
      create: c,
    });
    await prisma.loyaltyAccount.upsert({
      where: { customerId: cust.id },
      update: {},
      create: { customerId: cust.id, totalPoints: Math.floor(Math.random() * 500) },
    });
  }
  console.log('✅ Customers created');

  // ── Menu Add-Ons ───────────────────────────────────────────────────────────
  const addOns = [
    { name: 'Extra Mozzarella', price: 150, category: 'Extra Cheese' },
    { name: 'Extra Cheddar', price: 150, category: 'Extra Cheese' },
    { name: 'Extra Pepperoni', price: 200, category: 'Extra Toppings' },
    { name: 'Extra Chicken', price: 200, category: 'Extra Toppings' },
    { name: 'Mushrooms', price: 100, category: 'Extra Toppings' },
    { name: 'Olives', price: 100, category: 'Extra Toppings' },
    { name: 'Jalapeños', price: 80, category: 'Extra Toppings' },
    { name: 'BBQ Sauce', price: 80, category: 'Sauces' },
    { name: 'Ranch Sauce', price: 80, category: 'Sauces' },
    { name: 'Garlic Butter', price: 60, category: 'Sauces' },
  ];
  for (const a of addOns) {
    await prisma.menuAddOn.create({ data: a }).catch(() => {});
  }

  // ── Settings ───────────────────────────────────────────────────────────────
  const settings = [
    { key: 'restaurant_name', value: 'Topping Town', category: 'general' },
    { key: 'restaurant_address', value: '123 Pizza Street, Food City', category: 'general' },
    { key: 'restaurant_phone', value: '+92-300-0000000', category: 'general' },
    { key: 'tax_rate', value: '0.17', category: 'billing' },
    { key: 'currency', value: 'PKR', category: 'billing' },
    { key: 'currency_symbol', value: 'Rs.', category: 'billing' },
    { key: 'loyalty_points_per_unit', value: '10', category: 'loyalty' },
    { key: 'bronze_min', value: '0', category: 'loyalty' },
    { key: 'silver_min', value: '500', category: 'loyalty' },
    { key: 'gold_min', value: '2000', category: 'loyalty' },
    { key: 'platinum_min', value: '5000', category: 'loyalty' },
  ];
  for (const s of settings) {
    await prisma.setting.upsert({ where: { key: s.key }, update: { value: s.value }, create: s });
  }

  console.log('✅ Settings seeded');
  console.log('\n🎉 Database seeded successfully!');
  console.log('\nDemo credentials (password: Password123!):');
  console.log('  admin@toppingtown.com    → Super Admin');
  console.log('  manager@toppingtown.com  → Manager');
  console.log('  cashier@toppingtown.com  → Cashier');
  console.log('  waiter@toppingtown.com   → Waiter');
  console.log('  chef@toppingtown.com     → Chef');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
