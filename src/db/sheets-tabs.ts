export const SHEET_TABS = {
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
} as const;

export type SheetTab = keyof typeof SHEET_TABS;
