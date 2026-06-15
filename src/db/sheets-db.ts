import * as T from '../lib/sheets/table';
import { SHEET_TABS } from './sheets-tabs';
import {
  GarmentDeliveryStatus,
  IncidentStatus,
  OrderStatus,
} from '../constants/enums';

type Row = T.Row;

async function all(tab: keyof typeof SHEET_TABS): Promise<Row[]> {
  return T.readAll(tab);
}

async function save(tab: keyof typeof SHEET_TABS, rows: Row[]): Promise<void> {
  await T.writeAll(tab, SHEET_TABS[tab], rows);
}

function pickUser(r: Row) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    active: T.bool(r.active),
    roleId: r.role_id,
    clientId: r.client_id || null,
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
  };
}

function pickClient(r: Row) {
  return {
    id: r.id,
    name: r.name,
    contactName: r.contact_name || null,
    phone: r.phone || null,
    email: r.email || null,
    paymentMethod: r.payment_method || null,
    notes: r.notes || null,
    active: T.bool(r.active),
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
  };
}

function pickPrice(r: Row) {
  return {
    id: r.id,
    category: r.category,
    name: r.name,
    specification: r.specification || null,
    price: r.price,
    code: r.code,
    requiresLeonPlant: T.bool(r.requires_leon_plant),
    active: T.bool(r.active),
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
  };
}

function pickOrder(r: Row) {
  return {
    id: r.id,
    folio: r.folio,
    clientId: r.client_id,
    createdByUserId: r.created_by_user_id,
    entryDate: new Date(r.entry_date),
    promisedDeliveryDate: new Date(r.promised_delivery_date),
    status: r.status as OrderStatus,
    total: r.total,
    notes: r.notes || null,
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
  };
}

function pickGarment(r: Row) {
  return {
    id: r.id,
    orderId: r.order_id,
    priceItemId: r.price_item_id,
    tagNumber: r.tag_number,
    quantity: T.num(r.quantity),
    unitPrice: r.unit_price,
    lineTotal: r.line_total,
    requiresLeonPlant: T.bool(r.requires_leon_plant),
    estimatedReturnDate: r.estimated_return_date ? new Date(r.estimated_return_date) : null,
    deliveryStatus: r.delivery_status as GarmentDeliveryStatus,
    deliveredAt: r.delivered_at ? new Date(r.delivered_at) : null,
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
  };
}

export async function initSheets(): Promise<void> {
  for (const [tab, headers] of Object.entries(SHEET_TABS)) {
    await T.ensureTab(tab, headers);
  }
}

export async function findUserByEmail(email: string) {
  const users = await all('users');
  const row = users.find((u) => u.email === email);
  if (!row) return null;
  const user = pickUser(row);
  const roles = await all('roles');
  const roleRow = roles.find((r) => r.id === user.roleId);
  if (!roleRow) return null;
  const role = {
    id: roleRow.id,
    name: roleRow.name,
    code: roleRow.code,
    permissions: T.parseJson<string[]>(roleRow.permissions, []),
  };
  return { ...user, role };
}

export async function findUserAuthById(id: string) {
  const users = await all('users');
  const row = users.find((u) => u.id === id);
  if (!row) return null;
  const user = pickUser(row);
  const roles = await all('roles');
  const roleRow = roles.find((r) => r.id === user.roleId);
  if (!roleRow) return null;
  const role = {
    id: roleRow.id,
    name: roleRow.name,
    code: roleRow.code,
    permissions: T.parseJson<string[]>(roleRow.permissions, []),
  };
  return { ...user, role };
}

export async function findUserById(id: string, withRole = false, withClient = false) {
  const users = await all('users');
  const row = users.find((u) => u.id === id);
  if (!row) return null;
  const user = pickUser(row);
  const result: Record<string, unknown> = {
    id: user.id,
    name: user.name,
    email: user.email,
    clientId: user.clientId,
    active: user.active,
  };
  if (withRole) {
    const roles = await all('roles');
    const roleRow = roles.find((r) => r.id === user.roleId);
    if (roleRow) {
      result.role = {
        code: roleRow.code,
        name: roleRow.name,
        permissions: T.parseJson<string[]>(roleRow.permissions, []),
      };
    }
  }
  if (withClient && user.clientId) {
    const clients = await all('clients');
    const c = clients.find((x) => x.id === user.clientId);
    if (c) result.client = { id: c.id, name: c.name };
  }
  return result;
}

export async function isUserActive(id: string): Promise<boolean> {
  const users = await all('users');
  const row = users.find((u) => u.id === id);
  return row ? T.bool(row.active) : false;
}

export async function findRoleByCode(code: string) {
  const roles = await all('roles');
  const row = roles.find((r) => r.code === code);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    permissions: T.parseJson<string[]>(row.permissions, []),
  };
}

export async function createUser(data: {
  name: string;
  email: string;
  passwordHash: string;
  roleId: string;
  clientId?: string | null;
}) {
  const ts = T.now();
  const row: Row = {
    id: T.uuid(),
    role_id: data.roleId,
    client_id: data.clientId ?? '',
    name: data.name,
    email: data.email,
    password_hash: data.passwordHash,
    active: 'true',
    created_at: ts,
    updated_at: ts,
  };
  const users = await all('users');
  users.push(row);
  await save('users', users);
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    active: true,
    clientId: data.clientId ?? null,
  };
}

export async function updateUserPassword(userId: string, passwordHash: string) {
  const users = await all('users');
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw Object.assign(new Error('Usuario no encontrado'), { status: 404 });
  users[idx] = {
    ...users[idx]!,
    password_hash: passwordHash,
    updated_at: T.now(),
  };
  await save('users', users);
  return { id: userId };
}

async function enrichClient(clientId: string) {
  const clients = await all('clients');
  const schedules = await all('schedules');
  const users = await all('users');
  const orders = await all('orders');
  const c = clients.find((x) => x.id === clientId);
  if (!c) return null;
  const client = pickClient(c);
  const portalUser = users.find((u) => u.client_id === clientId);
  return {
    ...client,
    deliverySchedules: schedules
      .filter((s) => s.client_id === clientId)
      .map((s) => ({ dayOfWeek: s.day_of_week, deliveryTime: s.delivery_time })),
    portalUser: portalUser
      ? { id: portalUser.id, name: portalUser.name, email: portalUser.email, active: T.bool(portalUser.active) }
      : null,
    _count: { orders: orders.filter((o) => o.client_id === clientId).length },
  };
}

export async function findClients(clientIdFilter?: string) {
  const clients = await all('clients');
  const filtered = clientIdFilter
    ? clients.filter((c) => c.id === clientIdFilter && T.bool(c.active))
    : clients;
  return Promise.all(filtered.map((c) => enrichClient(c.id)));
}

export async function findClientById(id: string) {
  return enrichClient(id);
}

export async function findClientByNameInsensitive(name: string) {
  const clients = await all('clients');
  const row = clients.find((c) => c.name.toLowerCase() === name.toLowerCase());
  return row ? pickClient(row) : null;
}

export async function createClient(
  data: Record<string, unknown>,
  deliverySchedules?: Array<{ dayOfWeek: string; deliveryTime: string }>,
) {
  const ts = T.now();
  const id = T.uuid();
  const clients = await all('clients');
  clients.push({
    id,
    name: String(data.name),
    contact_name: String(data.contactName ?? ''),
    phone: String(data.phone ?? ''),
    email: String(data.email ?? ''),
    payment_method: String(data.paymentMethod ?? ''),
    notes: String(data.notes ?? ''),
    active: 'true',
    created_at: ts,
    updated_at: ts,
  });
  await save('clients', clients);
  if (deliverySchedules?.length) {
    const schedules = await all('schedules');
    for (const s of deliverySchedules) {
      schedules.push({
        id: T.uuid(),
        client_id: id,
        day_of_week: s.dayOfWeek,
        delivery_time: s.deliveryTime,
        created_at: ts,
        updated_at: ts,
      });
    }
    await save('schedules', schedules);
  }
  return enrichClient(id);
}

export async function updateClient(
  id: string,
  data: Record<string, unknown>,
  deliverySchedules?: Array<{ dayOfWeek: string; deliveryTime: string }>,
) {
  const ts = T.now();
  const clients = await all('clients');
  const idx = clients.findIndex((c) => c.id === id);
  if (idx < 0) throw Object.assign(new Error('Cliente no encontrado'), { status: 404 });
  const c = clients[idx]!;
  if (data.name) c.name = String(data.name);
  if (data.contactName !== undefined) c.contact_name = String(data.contactName ?? '');
  if (data.phone !== undefined) c.phone = String(data.phone ?? '');
  if (data.email !== undefined) c.email = String(data.email ?? '');
  if (data.paymentMethod !== undefined) c.payment_method = String(data.paymentMethod ?? '');
  if (data.notes !== undefined) c.notes = String(data.notes ?? '');
  if (data.active !== undefined) c.active = data.active ? 'true' : 'false';
  c.updated_at = ts;
  clients[idx] = c;
  await save('clients', clients);

  if (deliverySchedules) {
    let schedules = await all('schedules');
    schedules = schedules.filter((s) => s.client_id !== id);
    for (const s of deliverySchedules) {
      schedules.push({
        id: T.uuid(),
        client_id: id,
        day_of_week: s.dayOfWeek,
        delivery_time: s.deliveryTime,
        created_at: ts,
        updated_at: ts,
      });
    }
    await save('schedules', schedules);
  }
  return enrichClient(id);
}

export async function findPrices(category?: string) {
  const prices = await all('prices');
  return prices
    .filter((p) => T.bool(p.active) && (!category || p.category === category))
    .map(pickPrice)
    .sort((a, b) => `${a.category}${a.name}`.localeCompare(`${b.category}${b.name}`));
}

export async function findPricesByIds(ids: string[]) {
  const prices = await all('prices');
  return prices.filter((p) => ids.includes(p.id) && T.bool(p.active)).map(pickPrice);
}

export async function findPricesByCodes(codes: string[]) {
  const prices = await all('prices');
  return prices.filter((p) => codes.includes(p.code)).map(pickPrice);
}

async function enrichOrder(orderId: string, extra?: { deliveries?: boolean; incidents?: boolean }) {
  const orders = await all('orders');
  const row = orders.find((o) => o.id === orderId);
  if (!row) return null;
  const order = pickOrder(row);
  const clients = await all('clients');
  const users = await all('users');
  const garments = await all('garments');
  const prices = await all('prices');
  const incidents = await all('incidents');
  const deliveries = await all('deliveries');

  const client = clients.find((c) => c.id === order.clientId);
  const createdBy = users.find((u) => u.id === order.createdByUserId);
  const orderGarments = garments
    .filter((g) => g.order_id === orderId)
    .map((g) => {
      const garment = pickGarment(g);
      const price = prices.find((p) => p.id === garment.priceItemId);
      return {
        ...garment,
        priceItem: price
          ? { id: price.id, name: price.name, specification: price.specification || null, category: price.category }
          : { name: '', specification: null, category: '' },
      };
    })
    .sort((a, b) => a.tagNumber.localeCompare(b.tagNumber));

  const result: Record<string, unknown> = {
    ...order,
    client: client ? { id: client.id, name: client.name, phone: client.phone || null } : { id: order.clientId, name: '' },
    createdBy: createdBy ? { id: createdBy.id, name: createdBy.name } : { id: order.createdByUserId, name: '' },
    garments: orderGarments,
    _count: {
      incidents: incidents.filter((i) => i.order_id === orderId).length,
      deliveries: deliveries.filter((d) => d.order_id === orderId).length,
    },
  };

  if (extra?.deliveries) {
    const checklist = await all('checklist');
    result.deliveries = deliveries
      .filter((d) => d.order_id === orderId)
      .map((d) => {
        const by = users.find((u) => u.id === d.delivered_by_user_id);
        return {
          id: d.id,
          deliveredAt: new Date(d.delivered_at),
          onTime: T.bool(d.on_time),
          notes: d.notes || null,
          deliveredBy: by ? { id: by.id, name: by.name } : { id: d.delivered_by_user_id, name: '' },
          checklist: checklist.filter((c) => c.delivery_id === d.id),
        };
      })
      .sort((a, b) => b.deliveredAt.getTime() - a.deliveredAt.getTime());
  }

  if (extra?.incidents) {
    result.incidents = incidents
      .filter((i) => i.order_id === orderId)
      .map((i) => {
        const by = users.find((u) => u.id === i.reported_by_user_id);
        return {
          id: i.id,
          orderId: i.order_id,
          garmentId: i.garment_id || null,
          tagNumber: i.tag_number,
          type: i.type,
          description: i.description,
          status: i.status,
          resolutionNotes: i.resolution_notes || null,
          resolvedAt: i.resolved_at ? new Date(i.resolved_at) : null,
          createdAt: new Date(i.created_at),
          reportedBy: by ? { id: by.id, name: by.name } : { name: '' },
        };
      })
      .sort((a, b) => (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime());
  }

  return result;
}

export async function findOrders(filters: { clientId?: string; status?: string }) {
  const orders = await all('orders');
  const filtered = orders.filter((o) => {
    if (filters.clientId && o.client_id !== filters.clientId) return false;
    if (filters.status && o.status !== filters.status) return false;
    return true;
  });
  const enriched = await Promise.all(filtered.map((o) => enrichOrder(o.id)));
  return enriched
    .filter(Boolean)
    .sort((a, b) => (b!.createdAt as Date).getTime() - (a!.createdAt as Date).getTime());
}

export async function findOrderById(id: string, extra?: { deliveries?: boolean; incidents?: boolean }) {
  return enrichOrder(id, extra);
}

export async function findOrderRawById(id: string) {
  const orders = await all('orders');
  const row = orders.find((o) => o.id === id);
  return row ? pickOrder(row) : null;
}

export async function findLastOrderByFolioPrefix(prefix: string) {
  const orders = await all('orders');
  const matches = orders.filter((o) => o.folio.startsWith(prefix)).sort((a, b) => b.folio.localeCompare(a.folio));
  return matches[0] ? pickOrder(matches[0]) : null;
}

export async function createOrder(
  data: {
    folio: string;
    clientId: string;
    createdByUserId: string;
    entryDate: Date;
    promisedDeliveryDate: Date;
    notes?: string | null;
    total: number;
    status?: OrderStatus;
  },
  garmentRows: Array<{
    priceItemId: string;
    tagNumber: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    requiresLeonPlant: boolean;
    estimatedReturnDate?: Date | null;
  }>,
) {
  const ts = T.now();
  const orderId = T.uuid();
  const orders = await all('orders');
  orders.push({
    id: orderId,
    folio: data.folio,
    client_id: data.clientId,
    created_by_user_id: data.createdByUserId,
    entry_date: data.entryDate.toISOString().slice(0, 10),
    promised_delivery_date: data.promisedDeliveryDate.toISOString().slice(0, 10),
    status: data.status ?? OrderStatus.RECEIVED,
    total: String(data.total),
    notes: data.notes ?? '',
    created_at: ts,
    updated_at: ts,
  });
  await save('orders', orders);

  const garments = await all('garments');
  for (const g of garmentRows) {
    garments.push({
      id: T.uuid(),
      order_id: orderId,
      price_item_id: g.priceItemId,
      tag_number: g.tagNumber,
      quantity: String(g.quantity),
      unit_price: String(g.unitPrice),
      line_total: String(g.lineTotal),
      requires_leon_plant: g.requiresLeonPlant ? 'true' : 'false',
      estimated_return_date: g.estimatedReturnDate ? g.estimatedReturnDate.toISOString().slice(0, 10) : '',
      delivery_status: GarmentDeliveryStatus.PENDING,
      delivered_at: '',
      created_at: ts,
      updated_at: ts,
    });
  }
  await save('garments', garments);
  return enrichOrder(orderId);
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const orders = await all('orders');
  const idx = orders.findIndex((o) => o.id === id);
  if (idx < 0) throw Object.assign(new Error('Orden no encontrada'), { status: 404 });
  orders[idx]!.status = status;
  orders[idx]!.updated_at = T.now();
  await save('orders', orders);
  return enrichOrder(id);
}

export async function findGarmentsByOrderId(orderId: string) {
  const garments = await all('garments');
  return garments.filter((g) => g.order_id === orderId).map(pickGarment);
}

export async function findGarmentsDelivered(filters: {
  clientId?: string;
  deliveredFrom?: Date;
  deliveredTo?: Date;
  deliveryStatus?: GarmentDeliveryStatus;
}) {
  const garments = await all('garments');
  const orders = await all('orders');
  const prices = await all('prices');
  return garments
    .filter((g) => {
      if (filters.deliveryStatus && g.delivery_status !== filters.deliveryStatus) return false;
      const order = orders.find((o) => o.id === g.order_id);
      if (!order) return false;
      if (filters.clientId && order.client_id !== filters.clientId) return false;
      if (filters.deliveredFrom && g.delivered_at) {
        if (new Date(g.delivered_at) < filters.deliveredFrom) return false;
      }
      if (filters.deliveredTo && g.delivered_at) {
        if (new Date(g.delivered_at) > filters.deliveredTo) return false;
      }
      return true;
    })
    .map((g) => {
      const garment = pickGarment(g);
      const order = orders.find((o) => o.id === garment.orderId)!;
      const price = prices.find((p) => p.id === garment.priceItemId);
      return {
        ...garment,
        order: { id: order.id, folio: order.folio, clientId: order.client_id },
        priceItem: price
          ? { name: price.name, specification: price.specification || null }
          : { name: '', specification: null },
      };
    });
}

export async function sumGarmentLineTotals(filters: {
  clientId?: string;
  deliveryStatus?: GarmentDeliveryStatus;
  deliveredFrom?: Date;
  deliveredTo?: Date;
}) {
  const items = await findGarmentsDelivered({
    clientId: filters.clientId,
    deliveryStatus: filters.deliveryStatus,
    deliveredFrom: filters.deliveredFrom,
    deliveredTo: filters.deliveredTo,
  });
  return items.reduce((s, g) => s + Number(g.lineTotal), 0);
}

export async function createDeliveryTransaction(
  orderId: string,
  deliveredByUserId: string,
  onTime: boolean,
  notes: string | null,
  checklist: Array<{ garmentId: string; status: GarmentDeliveryStatus }>,
) {
  const ts = T.now();
  const now = new Date();
  const deliveries = await all('deliveries');
  const deliveryId = T.uuid();
  deliveries.push({
    id: deliveryId,
    order_id: orderId,
    delivered_by_user_id: deliveredByUserId,
    delivered_at: now.toISOString(),
    on_time: onTime ? 'true' : 'false',
    notes: notes ?? '',
    created_at: ts,
    updated_at: ts,
  });
  await save('deliveries', deliveries);

  const checklistRows = await all('checklist');
  for (const item of checklist) {
    checklistRows.push({
      id: T.uuid(),
      delivery_id: deliveryId,
      garment_id: item.garmentId,
      status: item.status,
      created_at: ts,
    });
  }
  await save('checklist', checklistRows);

  const garments = await all('garments');
  for (const item of checklist) {
    const idx = garments.findIndex((g) => g.id === item.garmentId);
    if (idx >= 0) {
      garments[idx]!.delivery_status = item.status;
      garments[idx]!.delivered_at =
        item.status === GarmentDeliveryStatus.DELIVERED ? now.toISOString() : '';
      garments[idx]!.updated_at = ts;
    }
  }
  await save('garments', garments);

  const orderGarments = garments.filter((g) => g.order_id === orderId);
  const allDelivered = orderGarments.every((g) => g.delivery_status === GarmentDeliveryStatus.DELIVERED);
  const hasIssues = orderGarments.some(
    (g) =>
      g.delivery_status === GarmentDeliveryStatus.MISSING ||
      g.delivery_status === GarmentDeliveryStatus.PENDING,
  );
  const orders = await all('orders');
  const oidx = orders.findIndex((o) => o.id === orderId);
  if (oidx >= 0) {
    orders[oidx]!.status = allDelivered
      ? OrderStatus.DELIVERED
      : hasIssues
        ? OrderStatus.PARTIAL_DELIVERY
        : orders[oidx]!.status;
    orders[oidx]!.updated_at = ts;
    await save('orders', orders);
  }

  const users = await all('users');
  const by = users.find((u) => u.id === deliveredByUserId);
  return {
    id: deliveryId,
    orderId,
    deliveredAt: now,
    onTime,
    notes,
    checklist,
    deliveredBy: by ? { id: by.id, name: by.name } : { id: deliveredByUserId, name: '' },
  };
}

export async function findIncidents(clientId?: string) {
  const incidents = await all('incidents');
  const orders = await all('orders');
  const garments = await all('garments');
  const prices = await all('prices');
  const users = await all('users');
  return incidents
    .filter((i) => {
      if (!clientId) return true;
      const order = orders.find((o) => o.id === i.order_id);
      return order?.client_id === clientId;
    })
    .map((i) => {
      const order = orders.find((o) => o.id === i.order_id);
      const garment = garments.find((g) => g.id === i.garment_id);
      const price = garment ? prices.find((p) => p.id === garment.price_item_id) : null;
      const by = users.find((u) => u.id === i.reported_by_user_id);
      return {
        id: i.id,
        orderId: i.order_id,
        garmentId: i.garment_id || null,
        tagNumber: i.tag_number,
        type: i.type,
        description: i.description,
        status: i.status,
        resolutionNotes: i.resolution_notes || null,
        resolvedAt: i.resolved_at ? new Date(i.resolved_at) : null,
        createdAt: new Date(i.created_at),
        order: order ? { id: order.id, folio: order.folio, clientId: order.client_id } : null,
        garment: garment
          ? {
              id: garment.id,
              tagNumber: garment.tag_number,
              priceItem: price ? { name: price.name, specification: price.specification || null } : null,
            }
          : null,
        reportedBy: by ? { id: by.id, name: by.name } : null,
      };
    })
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function findIncidentById(id: string) {
  const incidents = await all('incidents');
  const row = incidents.find((i) => i.id === id);
  if (!row) return null;
  const orders = await all('orders');
  const order = orders.find((o) => o.id === row.order_id);
  return {
    id: row.id,
    orderId: row.order_id,
    order: order ? pickOrder(order) : null,
  };
}

export async function createIncident(data: {
  orderId: string;
  garmentId?: string | null;
  tagNumber: string;
  type: string;
  description: string;
  reportedByUserId: string;
}) {
  const ts = T.now();
  const incidents = await all('incidents');
  const id = T.uuid();
  incidents.push({
    id,
    order_id: data.orderId,
    garment_id: data.garmentId ?? '',
    tag_number: data.tagNumber,
    type: data.type,
    description: data.description,
    reported_by_user_id: data.reportedByUserId,
    status: IncidentStatus.OPEN,
    resolution_notes: '',
    resolved_at: '',
    created_at: ts,
    updated_at: ts,
  });
  await save('incidents', incidents);
  const orders = await all('orders');
  const users = await all('users');
  const order = orders.find((o) => o.id === data.orderId);
  const by = users.find((u) => u.id === data.reportedByUserId);
  return {
    id,
    orderId: data.orderId,
    tagNumber: data.tagNumber,
    type: data.type,
    description: data.description,
    status: IncidentStatus.OPEN,
    order: order ? { folio: order.folio } : null,
    reportedBy: by ? { name: by.name } : null,
  };
}

export async function resolveIncident(id: string, resolutionNotes?: string) {
  const incidents = await all('incidents');
  const idx = incidents.findIndex((i) => i.id === id);
  if (idx < 0) throw Object.assign(new Error('Incidencia no encontrada'), { status: 404 });
  const ts = T.now();
  incidents[idx]!.status = IncidentStatus.RESOLVED;
  incidents[idx]!.resolution_notes = resolutionNotes ?? '';
  incidents[idx]!.resolved_at = ts;
  incidents[idx]!.updated_at = ts;
  await save('incidents', incidents);
  return {
    id,
    status: IncidentStatus.RESOLVED,
    resolutionNotes: resolutionNotes ?? null,
    resolvedAt: new Date(ts),
  };
}

export async function countOpenIncidents() {
  const incidents = await all('incidents');
  return incidents.filter((i) => i.status === IncidentStatus.OPEN).length;
}

export async function findPayments(clientId?: string) {
  const payments = await all('payments');
  const clients = await all('clients');
  const users = await all('users');
  return payments
    .filter((p) => !clientId || p.client_id === clientId)
    .map((p) => {
      const client = clients.find((c) => c.id === p.client_id);
      const by = users.find((u) => u.id === p.registered_by_user_id);
      return {
        id: p.id,
        clientId: p.client_id,
        amount: p.amount,
        method: p.method,
        reference: p.reference || null,
        paidAt: new Date(p.paid_at),
        weekEndingDate: p.week_ending_date ? new Date(p.week_ending_date) : null,
        notes: p.notes || null,
        client: client ? { id: client.id, name: client.name } : null,
        registeredBy: by ? { id: by.id, name: by.name } : null,
      };
    })
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());
}

export async function createPayment(data: {
  clientId: string;
  amount: number;
  method: string;
  reference?: string | null;
  paidAt: Date;
  weekEndingDate?: Date | null;
  notes?: string | null;
  registeredByUserId: string;
}) {
  const ts = T.now();
  const payments = await all('payments');
  const id = T.uuid();
  payments.push({
    id,
    client_id: data.clientId,
    amount: String(data.amount),
    method: data.method,
    reference: data.reference ?? '',
    paid_at: data.paidAt.toISOString(),
    registered_by_user_id: data.registeredByUserId,
    week_ending_date: data.weekEndingDate ? data.weekEndingDate.toISOString().slice(0, 10) : '',
    notes: data.notes ?? '',
    created_at: ts,
    updated_at: ts,
  });
  await save('payments', payments);
  const clients = await all('clients');
  const users = await all('users');
  const client = clients.find((c) => c.id === data.clientId);
  const by = users.find((u) => u.id === data.registeredByUserId);
  return {
    id,
    clientId: data.clientId,
    amount: data.amount,
    method: data.method,
    reference: data.reference ?? null,
    paidAt: data.paidAt,
    client: client ? { name: client.name } : null,
    registeredBy: by ? { name: by.name } : null,
  };
}

export async function sumPayments(filters: { clientId?: string; paidFrom?: Date; paidTo?: Date }) {
  const payments = await all('payments');
  return payments
    .filter((p) => {
      if (filters.clientId && p.client_id !== filters.clientId) return false;
      const paid = new Date(p.paid_at);
      if (filters.paidFrom && paid < filters.paidFrom) return false;
      if (filters.paidTo && paid > filters.paidTo) return false;
      return true;
    })
    .reduce((s, p) => s + Number(p.amount), 0);
}

export async function findActiveOrders() {
  const orders = await all('orders');
  const activeStatuses = new Set<string>([
    OrderStatus.RECEIVED,
    OrderStatus.IN_PROCESS,
    OrderStatus.READY,
    OrderStatus.PARTIAL_DELIVERY,
  ]);
  const filtered = orders.filter((o) => activeStatuses.has(o.status));
  const clients = await all('clients');
  const garments = await all('garments');
  return filtered.map((o) => {
    const order = pickOrder(o);
    const client = clients.find((c) => c.id === order.clientId);
    const gs = garments.filter((g) => g.order_id === order.id).map(pickGarment);
    return {
      ...order,
      client: client ? { id: client.id, name: client.name } : { id: order.clientId, name: '' },
      garments: gs.map((g) => ({
        requiresLeonPlant: g.requiresLeonPlant,
        estimatedReturnDate: g.estimatedReturnDate,
        deliveryStatus: g.deliveryStatus,
      })),
    };
  });
}

export async function findLeonTransitGarments(limit = 20) {
  const garments = await all('garments');
  const orders = await all('orders');
  const prices = await all('prices');
  const clients = await all('clients');
  return garments
    .filter(
      (g) =>
        T.bool(g.requires_leon_plant) &&
        g.delivery_status === GarmentDeliveryStatus.PENDING &&
        g.estimated_return_date,
    )
    .map((g) => {
      const order = orders.find((o) => o.id === g.order_id)!;
      const client = clients.find((c) => c.id === order.client_id);
      const price = prices.find((p) => p.id === g.price_item_id);
      return {
        tagNumber: g.tag_number,
        estimatedReturnDate: new Date(g.estimated_return_date),
        order: { folio: order.folio, client: { name: client?.name ?? '' } },
        priceItem: { name: price?.name ?? '' },
      };
    })
    .sort((a, b) => a.estimatedReturnDate.getTime() - b.estimatedReturnDate.getTime())
    .slice(0, limit);
}

export async function findActiveClients() {
  const clients = await all('clients');
  return clients.filter((c) => T.bool(c.active)).map(pickClient).sort((a, b) => a.name.localeCompare(b.name));
}

export async function clientHasPortalUser(clientId: string) {
  const users = await all('users');
  return users.some((u) => u.client_id === clientId);
}
