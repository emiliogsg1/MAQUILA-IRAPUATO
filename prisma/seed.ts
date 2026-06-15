import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PRICE_LIST } from './price-list';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  const roles = [
    {
      name: 'Dueño',
      code: 'OWNER',
      permissions: [
        'client:read', 'client:write',
        'user:read', 'user:write',
        'price:read', 'price:write',
        'order:read', 'order:write',
        'delivery:read', 'delivery:write',
        'incident:read', 'incident:write',
        'payment:read', 'payment:write',
        'account:read',
        'dashboard:read',
        'import:write',
        'audit:read',
      ],
    },
    {
      name: 'Empleado',
      code: 'EMPLOYEE',
      permissions: [
        'client:read',
        'price:read',
        'order:read', 'order:write',
        'delivery:read', 'delivery:write',
        'incident:read', 'incident:write',
      ],
    },
    {
      name: 'Cliente maquilero',
      code: 'CLIENT',
      permissions: [
        'order:read',
        'account:read',
        'incident:read',
      ],
    },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, permissions: role.permissions },
      create: role,
    });
  }
  console.log('✅ Roles created');

  for (const item of PRICE_LIST) {
    await prisma.priceItem.upsert({
      where: { code: item.code },
      update: {
        category: item.category,
        name: item.name,
        specification: item.specification,
        price: item.price,
        requiresLeonPlant: item.requiresLeonPlant ?? false,
        active: true,
      },
      create: {
        category: item.category,
        name: item.name,
        specification: item.specification,
        price: item.price,
        code: item.code,
        requiresLeonPlant: item.requiresLeonPlant ?? false,
        active: true,
      },
    });
  }
  console.log(`✅ ${PRICE_LIST.length} price items created`);

  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'OWNER' } });
  const passwordHash = await bcrypt.hash('cambiar123', 12);

  await prisma.user.upsert({
    where: { email: 'owner@oneprice.local' },
    update: { passwordHash, roleId: ownerRole.id, active: true },
    create: {
      name: 'Dueño One Price',
      email: 'owner@oneprice.local',
      passwordHash,
      roleId: ownerRole.id,
      active: true,
    },
  });
  console.log('✅ Owner user created (owner@oneprice.local / cambiar123)');

  const employeeRole = await prisma.role.findUniqueOrThrow({ where: { code: 'EMPLOYEE' } });
  await prisma.user.upsert({
    where: { email: 'empleado@oneprice.local' },
    update: { passwordHash, roleId: employeeRole.id, active: true },
    create: {
      name: 'Operador Irapuato',
      email: 'empleado@oneprice.local',
      passwordHash,
      roleId: employeeRole.id,
      active: true,
    },
  });
  console.log('✅ Employee user created (empleado@oneprice.local / cambiar123)');

  // ─── Demo clients & data ───────────────────────────────────────────────────

  const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'owner@oneprice.local' } });
  const employee = await prisma.user.findUniqueOrThrow({ where: { email: 'empleado@oneprice.local' } });
  const clientRole = await prisma.role.findUniqueOrThrow({ where: { code: 'CLIENT' } });

  const weekdaySchedules = () =>
    ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'].map((dayOfWeek) => ({
      dayOfWeek: dayOfWeek as 'MONDAY',
      deliveryTime: '14:30',
    }));

  async function ensureClient(
    name: string,
    extra: { contactName?: string; phone?: string; email?: string },
  ) {
    let client = await prisma.client.findFirst({ where: { name } });
    if (!client) {
      client = await prisma.client.create({
        data: {
          name,
          contactName: extra.contactName,
          phone: extra.phone,
          email: extra.email,
          paymentMethod: 'Semanal - viernes',
          deliverySchedules: { create: weekdaySchedules() },
        },
      });
    }
    return client;
  }

  const fresco = await ensureClient('Lavandería El Fresco', {
    contactName: 'María González',
    phone: '462 123 4567',
    email: 'maria@elfresco.local',
  });
  const cleanExpress = await ensureClient('Clean Express Irapuato', {
    contactName: 'Roberto Sánchez',
    phone: '462 987 6543',
    email: 'roberto@cleanexpress.local',
  });
  const lavaRapido = await ensureClient('Lava Rápido Centro', {
    contactName: 'Ana Torres',
    phone: '462 555 0100',
    email: 'ana@lavarapido.local',
  });
  console.log('✅ 3 demo clients created');

  await prisma.user.upsert({
    where: { email: 'cliente@fresco.local' },
    update: { passwordHash, roleId: clientRole.id, clientId: fresco.id, active: true },
    create: {
      name: 'María González',
      email: 'cliente@fresco.local',
      passwordHash,
      roleId: clientRole.id,
      clientId: fresco.id,
      active: true,
    },
  });
  console.log('✅ Portal user (cliente@fresco.local / cambiar123)');

  const camisa = await prisma.priceItem.findUniqueOrThrow({ where: { code: 'TIN_CAMISA' } });
  const blusa = await prisma.priceItem.findUniqueOrThrow({ where: { code: 'TIN_BLUSA' } });
  const bata = await prisma.priceItem.findUniqueOrThrow({ where: { code: 'TIN_BATA' } });
  const tenido = await prisma.priceItem.findUniqueOrThrow({ where: { code: 'TIN_TENIDO' } });

  const d = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    date.setHours(12, 0, 0, 0);
    return date;
  };

  async function ensureOrder(
    folio: string,
    data: {
      clientId: string;
      entryDate: Date;
      promisedDate: Date;
      status: 'RECEIVED' | 'IN_PROCESS' | 'READY' | 'DELIVERED' | 'PARTIAL_DELIVERY';
      notes?: string;
      garments: Array<{
        priceItemId: string;
        tagNumber: string;
        quantity: number;
        unitPrice: number;
        requiresLeonPlant?: boolean;
        estimatedReturnDate?: Date;
        deliveryStatus?: 'PENDING' | 'DELIVERED' | 'MISSING';
        deliveredAt?: Date;
      }>;
    },
  ) {
    const existing = await prisma.order.findUnique({ where: { folio } });
    if (existing) return existing;

    const total = data.garments.reduce((s, g) => s + g.unitPrice * g.quantity, 0);
    return prisma.order.create({
      data: {
        folio,
        clientId: data.clientId,
        createdByUserId: owner.id,
        entryDate: data.entryDate,
        promisedDeliveryDate: data.promisedDate,
        status: data.status,
        notes: data.notes,
        total,
        garments: {
          create: data.garments.map((g) => ({
            priceItemId: g.priceItemId,
            tagNumber: g.tagNumber,
            quantity: g.quantity,
            unitPrice: g.unitPrice,
            lineTotal: g.unitPrice * g.quantity,
            requiresLeonPlant: g.requiresLeonPlant ?? false,
            estimatedReturnDate: g.estimatedReturnDate,
            deliveryStatus: g.deliveryStatus ?? 'PENDING',
            deliveredAt: g.deliveredAt,
          })),
        },
      },
    });
  }

  const orderInProcess = await ensureOrder('OP-FRESCO-20260610-001', {
    clientId: fresco.id,
    entryDate: d(-5),
    promisedDate: d(1),
    status: 'IN_PROCESS',
    notes: 'Cliente pide entrega antes de las 3pm',
    garments: [
      { priceItemId: camisa.id, tagNumber: '1042', quantity: 1, unitPrice: 52 },
      { priceItemId: blusa.id, tagNumber: '1043', quantity: 1, unitPrice: 30 },
      {
        priceItemId: tenido.id,
        tagNumber: '1044',
        quantity: 1,
        unitPrice: 85,
        requiresLeonPlant: true,
        estimatedReturnDate: d(3),
      },
    ],
  });

  await ensureOrder('OP-CLEAN-20260612-001', {
    clientId: cleanExpress.id,
    entryDate: d(-3),
    promisedDate: d(2),
    status: 'READY',
    garments: [
      { priceItemId: camisa.id, tagNumber: '2201', quantity: 2, unitPrice: 52 },
      { priceItemId: bata.id, tagNumber: '2202', quantity: 1, unitPrice: 119 },
    ],
  });

  const orderOverdue = await ensureOrder('OP-LAVA-20260605-001', {
    clientId: lavaRapido.id,
    entryDate: d(-10),
    promisedDate: d(-2),
    status: 'IN_PROCESS',
    garments: [
      { priceItemId: camisa.id, tagNumber: '3301', quantity: 1, unitPrice: 52 },
      { priceItemId: blusa.id, tagNumber: '3302', quantity: 1, unitPrice: 30 },
    ],
  });

  const orderDelivered = await ensureOrder('OP-FRESCO-20260601-001', {
    clientId: fresco.id,
    entryDate: d(-14),
    promisedDate: d(-7),
    status: 'DELIVERED',
    garments: [
      {
        priceItemId: camisa.id,
        tagNumber: '1001',
        quantity: 1,
        unitPrice: 52,
        deliveryStatus: 'DELIVERED',
        deliveredAt: d(-7),
      },
      {
        priceItemId: blusa.id,
        tagNumber: '1002',
        quantity: 1,
        unitPrice: 30,
        deliveryStatus: 'DELIVERED',
        deliveredAt: d(-7),
      },
    ],
  });

  if (orderDelivered) {
    const deliveryExists = await prisma.delivery.findFirst({ where: { orderId: orderDelivered.id } });
    if (!deliveryExists) {
      const garments = await prisma.orderGarment.findMany({ where: { orderId: orderDelivered.id } });
      await prisma.delivery.create({
        data: {
          orderId: orderDelivered.id,
          deliveredByUserId: employee.id,
          deliveredAt: d(-7),
          onTime: true,
          notes: 'Entrega completa',
          checklist: {
            create: garments.map((g) => ({
              garmentId: g.id,
              status: 'DELIVERED',
            })),
          },
        },
      });
    }
  }

  const incidentExists = await prisma.incident.findFirst({
    where: { tagNumber: '1044' },
  });
  if (!incidentExists && orderInProcess) {
    const garment = await prisma.orderGarment.findFirst({
      where: { orderId: orderInProcess.id, tagNumber: '1044' },
    });
    await prisma.incident.create({
      data: {
        orderId: orderInProcess.id,
        garmentId: garment?.id,
        tagNumber: '1044',
        type: 'STAIN',
        description: 'Mancha persistente en prenda teñida — en revisión planta León',
        status: 'OPEN',
        reportedByUserId: employee.id,
      },
    });
  }

  const paymentExists = await prisma.payment.findFirst({
    where: { clientId: fresco.id, reference: 'DEMO-SEED' },
  });
  if (!paymentExists) {
    await prisma.payment.create({
      data: {
        clientId: fresco.id,
        amount: 50,
        method: 'TRANSFER',
        reference: 'DEMO-SEED',
        paidAt: d(-7),
        registeredByUserId: owner.id,
        notes: 'Anticipo semana anterior',
      },
    });
  }

  console.log('✅ Demo orders, delivery, incident and payment created');

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
