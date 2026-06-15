import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { PRICE_LIST } from '../prisma/price-list';
import * as T from '../src/lib/sheets/table';

const TABS = {
  roles: ['id', 'name', 'code', 'permissions', 'created_at', 'updated_at'],
  users: ['id', 'role_id', 'client_id', 'name', 'email', 'password_hash', 'active', 'created_at', 'updated_at'],
  clients: ['id', 'name', 'contact_name', 'phone', 'email', 'payment_method', 'notes', 'active', 'created_at', 'updated_at'],
  schedules: ['id', 'client_id', 'day_of_week', 'delivery_time', 'created_at', 'updated_at'],
  prices: ['id', 'category', 'name', 'specification', 'price', 'code', 'requires_leon_plant', 'active', 'created_at', 'updated_at'],
  orders: ['id', 'folio', 'client_id', 'created_by_user_id', 'entry_date', 'promised_delivery_date', 'status', 'total', 'notes', 'created_at', 'updated_at'],
  garments: ['id', 'order_id', 'price_item_id', 'tag_number', 'quantity', 'unit_price', 'line_total', 'requires_leon_plant', 'estimated_return_date', 'delivery_status', 'delivered_at', 'created_at', 'updated_at'],
  deliveries: ['id', 'order_id', 'delivered_by_user_id', 'delivered_at', 'on_time', 'notes', 'created_at', 'updated_at'],
  checklist: ['id', 'delivery_id', 'garment_id', 'status', 'created_at'],
  incidents: ['id', 'order_id', 'garment_id', 'tag_number', 'type', 'description', 'reported_by_user_id', 'status', 'resolution_notes', 'resolved_at', 'created_at', 'updated_at'],
  payments: ['id', 'client_id', 'amount', 'method', 'reference', 'paid_at', 'registered_by_user_id', 'week_ending_date', 'notes', 'created_at', 'updated_at'],
};

async function main() {
  if (process.env.DATA_STORE !== 'sheets') {
    console.log('Set DATA_STORE=sheets in .env');
    process.exit(1);
  }

  for (const [tab, headers] of Object.entries(TABS)) {
    await T.ensureTab(tab, headers);
  }

  const ts = T.now();
  const passwordHash = await bcrypt.hash('cambiar123', 12);

  const roles = [
    { id: T.uuid(), name: 'Dueño', code: 'OWNER', permissions: JSON.stringify(['client:read','client:write','user:read','user:write','price:read','price:write','order:read','order:write','delivery:read','delivery:write','incident:read','incident:write','payment:read','payment:write','account:read','dashboard:read','import:write','audit:read']), created_at: ts, updated_at: ts },
    { id: T.uuid(), name: 'Empleado', code: 'EMPLOYEE', permissions: JSON.stringify(['client:read','price:read','order:read','order:write','delivery:read','delivery:write','incident:read','incident:write']), created_at: ts, updated_at: ts },
    { id: T.uuid(), name: 'Cliente maquilero', code: 'CLIENT', permissions: JSON.stringify(['order:read','account:read','incident:read']), created_at: ts, updated_at: ts },
  ];
  await T.writeAll('roles', TABS.roles, roles);

  const ownerRole = roles[0]!;
  const employeeRole = roles[1]!;

  const users = [
    { id: T.uuid(), role_id: ownerRole.id, client_id: '', name: 'Dueño One Price', email: 'owner@oneprice.local', password_hash: passwordHash, active: 'true', created_at: ts, updated_at: ts },
    { id: T.uuid(), role_id: employeeRole.id, client_id: '', name: 'Operador Irapuato', email: 'empleado@oneprice.local', password_hash: passwordHash, active: 'true', created_at: ts, updated_at: ts },
  ];
  await T.writeAll('users', TABS.users, users);

  const prices = PRICE_LIST.map((p) => ({
    id: T.uuid(),
    category: p.category,
    name: p.name,
    specification: p.specification ?? '',
    price: String(p.price),
    code: p.code,
    requires_leon_plant: p.requiresLeonPlant ? 'true' : 'false',
    active: 'true',
    created_at: ts,
    updated_at: ts,
  }));
  await T.writeAll('prices', TABS.prices, prices);

  console.log('✅ Sheets: roles, users,', prices.length, 'prices');
  console.log('   owner@oneprice.local / cambiar123');
  console.log('🎉 Sheets seed complete');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
