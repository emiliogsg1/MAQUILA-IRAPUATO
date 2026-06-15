import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertOwner } from '../utils/access';

const router = Router();

router.post('/orders/csv', requireAuth, requirePermissions('import:write'), async (req: AuthRequest, res, next) => {
  try {
    assertOwner(req.user!.role);
    const { csvContent } = req.body as { csvContent?: string };
    if (!csvContent?.trim()) {
      return res.status(400).json({ message: 'CSV vacío' });
    }

    const lines = csvContent.trim().split(/\r?\n/).filter(Boolean);
    const header = lines[0]!.toLowerCase().split(',').map((h) => h.trim());
    const required = ['client_name', 'entry_date', 'promised_delivery_date', 'price_code', 'tag_number', 'quantity'];
    for (const col of required) {
      if (!header.includes(col)) {
        return res.status(400).json({ message: `Columna faltante: ${col}` });
      }
    }

    const rows = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim());
      const get = (col: string) => values[header.indexOf(col)] ?? '';
      return {
        clientName: get('client_name'),
        entryDate: get('entry_date'),
        promisedDeliveryDate: get('promised_delivery_date'),
        priceCode: get('price_code'),
        tagNumber: get('tag_number'),
        quantity: parseInt(get('quantity') || '1', 10),
        estimatedReturnDate: get('estimated_return_date') || undefined,
        notes: get('notes') || undefined,
      };
    });

    const grouped = new Map<string, typeof rows>();
    for (const row of rows) {
      const key = `${row.clientName}|${row.entryDate}|${row.promisedDeliveryDate}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(row);
    }

    const results: Array<{ folio: string; garmentCount: number }> = [];

    for (const [, orderRows] of grouped) {
      const first = orderRows[0]!;
      const client = await prisma.client.findFirst({
        where: { name: { equals: first.clientName, mode: 'insensitive' } },
      });
      if (!client) {
        return res.status(400).json({ message: `Cliente no encontrado: ${first.clientName}` });
      }

      const codes = [...new Set(orderRows.map((r) => r.priceCode))];
      const priceItems = await prisma.priceItem.findMany({ where: { code: { in: codes } } });
      const priceMap = new Map(priceItems.map((p) => [p.code, p]));

      let total = 0;
      const garmentData = orderRows.map((row) => {
        const item = priceMap.get(row.priceCode);
        if (!item) throw Object.assign(new Error(`Precio no encontrado: ${row.priceCode}`), { status: 400 });
        const unitPrice = Number(item.price);
        const lineTotal = unitPrice * row.quantity;
        total += lineTotal;
        return {
          priceItemId: item.id,
          tagNumber: row.tagNumber,
          quantity: row.quantity,
          unitPrice,
          lineTotal,
          requiresLeonPlant: item.requiresLeonPlant,
          estimatedReturnDate: row.estimatedReturnDate ? new Date(row.estimatedReturnDate) : null,
        };
      });

      const slug = client.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      const prefix = `OP-${slug}-${first.entryDate.replace(/-/g, '')}`;
      const last = await prisma.order.findFirst({
        where: { folio: { startsWith: prefix } },
        orderBy: { folio: 'desc' },
      });
      let seq = last ? parseInt(last.folio.split('-').pop() ?? '0', 10) + 1 : 1;

      const order = await prisma.order.create({
        data: {
          folio: `${prefix}-${String(seq).padStart(4, '0')}`,
          clientId: client.id,
          createdByUserId: req.user!.sub,
          entryDate: new Date(first.entryDate),
          promisedDeliveryDate: new Date(first.promisedDeliveryDate),
          notes: first.notes ?? 'Importado desde CSV',
          total,
          status: OrderStatus.RECEIVED,
          garments: { create: garmentData },
        },
      });
      results.push({ folio: order.folio, garmentCount: garmentData.length });
    }

    res.status(201).json({ importedOrders: results.length, orders: results });
  } catch (e) {
    next(e);
  }
});

export default router;
