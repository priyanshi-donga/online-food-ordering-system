export const DELIVERY_SPEED_OPTIONS = [
  {
    id: 'express',
    label: 'Superfast Express Delivery',
    time: '15–20 Mins',
    badge: '⚡ Priority Kitchen',
    badgeColor: 'bg-danger text-white',
    icon: 'bi-lightning-charge-fill text-danger',
    desc: 'Priority kitchen preparation & dedicated direct rider dispatch in Surat.',
  },
  {
    id: 'standard',
    label: 'Standard Hot Delivery',
    time: '30–35 Mins',
    badge: '🔥 Most Popular',
    badgeColor: 'bg-primary text-white',
    icon: 'bi-bicycle text-primary',
    desc: 'Freshly prepared to order & delivered steaming hot in insulated thermal bags.',
  },
  {
    id: 'eco',
    label: 'Eco-Saver Scheduled Slot',
    time: '45–50 Mins',
    badge: '🌿 Eco Route',
    badgeColor: 'bg-success text-white',
    icon: 'bi-tree-fill text-success',
    desc: 'Eco-friendly grouped Surat delivery route for relaxed dining.',
  },
];

export function validateIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) {
    return { isValid: false, digits: '', message: 'Phone number is required (10 digits).' };
  }
  if (digits.length !== 10) {
    return {
      isValid: false,
      digits,
      message: `Phone number must be exactly 10 digits (currently ${digits.length} digits).`,
    };
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      isValid: false,
      digits,
      message: 'Enter a valid Indian mobile number starting with 6, 7, 8, or 9.',
    };
  }
  return { isValid: true, digits, message: 'Valid 10-digit mobile number' };
}

export function validateEmail(email) {
  const clean = String(email || '').trim();
  if (!clean) return { isValid: false, message: 'Email address is required.' };
  const ok = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(clean);
  return {
    isValid: ok,
    message: ok ? 'Valid email address' : 'Please enter a valid email address (e.g. name@gmail.com).',
  };
}

export function validateName(name) {
  const clean = String(name || '').trim();
  if (clean.length < 2) {
    return { isValid: false, message: 'Full name must be at least 2 characters long.' };
  }
  if (!/^[a-zA-Z\s.]{2,60}$/.test(clean)) {
    return { isValid: false, message: 'Name should contain only letters and spaces.' };
  }
  return { isValid: true, message: 'Valid name' };
}

export function getPasswordChecks(password) {
  const pwd = String(password || '');
  const checks = {
    minLength: pwd.length >= 8,
    hasUpper: /[A-Z]/.test(pwd),
    hasLower: /[a-z]/.test(pwd),
    hasNumber: /[0-9]/.test(pwd),
    hasSpecial: /[!@#$%^&*(),.?":{}|<>_\-=+]/.test(pwd),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const isValid = checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber && checks.hasSpecial;
  let message = '';
  if (!checks.minLength) message = 'Password must be at least 8 characters long.';
  else if (!checks.hasUpper) message = 'Password must include at least 1 uppercase letter (A-Z).';
  else if (!checks.hasLower) message = 'Password must include at least 1 lowercase letter (a-z).';
  else if (!checks.hasNumber) message = 'Password must include at least 1 number (0-9).';
  else if (!checks.hasSpecial) message = 'Password must include at least 1 special character (@, #, $, !, etc.).';

  return { isValid, score, checks, message };
}

export function saveOrderMeta(orderId, meta) {
  try {
    const all = JSON.parse(localStorage.getItem('surat_rasoi_order_meta') || '{}');
    all[String(orderId)] = { ...(all[String(orderId)] || {}), ...meta };
    localStorage.setItem('surat_rasoi_order_meta', JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function getOrderMeta(orderId) {
  try {
    const all = JSON.parse(localStorage.getItem('surat_rasoi_order_meta') || '{}');
    return all[String(orderId)] || null;
  } catch {
    return null;
  }
}

export function buildWhatsAppOrderBillText(order, customMeta = {}) {
  const meta = { ...(getOrderMeta(order?.id) || {}), ...customMeta };
  const speedObj =
    DELIVERY_SPEED_OPTIONS.find((s) => s.id === meta.deliverySpeed) || DELIVERY_SPEED_OPTIONS[1];
  const items = order?.order_items || order?.items || [];
  const itemsLines = items
    .map(
      (itm) =>
        `• ${itm.quantity}x ${itm.food_name || itm.food?.name || `Dish #${itm.food_id}`} — ₹${Number(
          itm.price * itm.quantity
        ).toFixed(2)}`
    )
    .join('\n');

  const customerName =
    order?.user_name || order?.user?.name || meta.customerName || 'Valued Customer';
  const customerPhone =
    meta.customerPhone || order?.user_phone || order?.user?.phoneno || '';
  const payMethod = order?.payment?.payment_method || meta.paymentMethod || 'COD';
  const payStatus =
    order?.payment?.status || order?.payment?.payment_status || order?.payment_status || 'Pending';
  const addr = order?.delivery_address_snapshot
    ? `${order.delivery_address_snapshot.house_no || ''}, ${order.delivery_address_snapshot.area || 'Surat'} - ${
        order.delivery_address_snapshot.pincode || ''
      }`
    : order?.address
    ? `${order.address.address}, ${order.address.city} - ${order.address.pincode}`
    : 'Surat, Gujarat';

  const dateStr = order?.created_at
    ? new Date(order.created_at).toLocaleString()
    : new Date().toLocaleString();

  return (
    `*🍽️ SURAT RASOI — ORDER CONFIRMATION & BILL*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `✅ *Order Status:* ${(order?.status || 'Confirmed').replace(/_/g, ' ')}\n` +
    `🧾 *Order ID:* #${order?.id}\n` +
    `📅 *Date:* ${dateStr}\n` +
    `👤 *Customer:* ${customerName}\n` +
    (customerPhone ? `📞 *Phone:* +91 ${customerPhone}\n` : '') +
    `🚀 *Delivery Speed:* ${speedObj.label} (${speedObj.time})\n` +
    `💳 *Payment:* ${payMethod} (${payStatus})\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `*🍛 ORDERED DISHES:*\n` +
    `${itemsLines || '• Freshly Prepared Items'}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🚚 *Delivery Charge:* FREE\n` +
    `💰 *GRAND TOTAL:* *₹${Number(order?.total_amount || 0).toFixed(2)}*\n` +
    `📍 *Delivery Address:* ${addr}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Thank you for ordering from *Surat Rasoi Royal Kitchen*! 🙏`
  );
}

export function openWhatsAppOrderBill(order, phoneOverride = '') {
  const meta = getOrderMeta(order?.id) || {};
  const rawPhone =
    phoneOverride ||
    meta.customerPhone ||
    order?.user_phone ||
    order?.user?.phoneno ||
    localStorage.getItem('last_whatsapp_phone') ||
    '';
  const digits = String(rawPhone).replace(/\D/g, '').slice(-10);
  const text = buildWhatsAppOrderBillText(order, { customerPhone: digits });
  const encoded = encodeURIComponent(text);
  const targetPhone = digits.length === 10 ? `91${digits}` : '';
  const url = targetPhone
    ? `https://wa.me/${targetPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return url;
}

