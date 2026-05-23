import QRCode from "qrcode";
import { SaleResponse, SaleDetailResponse } from "@/types";

const STORE_NAME = "MV - Arroz al Wok";
const STORE_ADDRESS = "COCINA OCULTA";
const STORE_PHONE = "3182786499 - 3188934786";
const STORE_NIT = "VALLEDUPAR - COLOMBIA";

function buildHtml(content: string): string {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>Factura</title>

<style>
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html,
  body {
    width: 80mm;
    max-width: 80mm;
    background: #fff;
    color: #000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 12px;
    font-weight: 700;
  }

  body {
    padding: 3mm;
  }

  .center {
    text-align: center;
  }

  .right {
    text-align: right;
  }

  .bold {
    font-weight: 700;
  }

  .title {
    font-size: 22px;
    font-weight: 900;
    letter-spacing: 1px;
  }

  .subtitle {
    font-size: 14px;
    margin-top: 2px;
  }

  .section-title {
    text-align: center;
    font-size: 15px;
    margin: 6px 0;
    font-weight: 900;
  }

  .divider {
    border-top: 1px dashed #000;
    margin: 6px 0;
  }

  .divider-solid {
    border-top: 2px solid #000;
    margin: 6px 0;
  }

  .meta {
    margin-bottom: 2px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 4px;
  }

  thead td {
    font-size: 11px;
    padding-bottom: 4px;
  }

  tbody td {
    padding: 4px 0;
    vertical-align: top;
  }

  .qty {
    width: 28px;
  }

  .product {
    font-size: 13px;
    text-transform: uppercase;
    line-height: 1.2;
  }

  .item-note {
    font-size: 10px;
    font-weight: 400;
    font-style: italic;
    text-transform: uppercase;
    color: #555;
    margin-top: 2px;
  }

  .price {
    text-align: right;
    white-space: nowrap;
    width: 70px;
  }

  .subtotal {
    text-align: right;
    white-space: nowrap;
    width: 75px;
  }

  .total-section {
    margin-top: 8px;
  }

  .total-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 16px;
    font-weight: 900;
    padding-top: 6px;
  }

  .notes {
    margin-top: 6px;
    font-size: 12px;
    text-transform: uppercase;
  }

  .footer {
    margin-top: 10px;
    text-align: center;
    font-size: 12px;
    line-height: 1.4;
  }

  .qr-container {
    margin-top: 10px;
    text-align: center;
  }

  .qr {
    width: 150px;
    height: 150px;
  }

  .qr-text {
    margin-top: 4px;
    font-size: 10px;
  }

  @media print {
    @page {
      size: 80mm auto;
      margin: 0;
    }

    html,
    body {
      width: 80mm;
      max-width: 80mm;
    }

    body {
      padding: 3mm;
    }
  }
</style>
</head>

<body>
${content}

</body>
</html>
`;
}

function buildComandaHtml(content: string): string {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>Comanda</title>

<style>
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html,
  body {
    width: 80mm;
    max-width: 80mm;
    background: #fff;
    color: #000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px;
    font-weight: 700;
  }

  body {
    padding: 3mm;
  }

  .center { text-align: center; }

  .title {
    font-size: 20px;
    font-weight: 900;
    letter-spacing: 1px;
  }

  .section-title {
    text-align: center;
    font-size: 16px;
    margin: 6px 0;
    font-weight: 900;
  }

  .divider {
    border-top: 1px dashed #000;
    margin: 6px 0;
  }

  .divider-solid {
    border-top: 2px solid #000;
    margin: 6px 0;
  }

  .meta {
    margin-bottom: 3px;
    font-size: 13px;
  }

  .items {
    margin-top: 4px;
  }

  .item {
    display: flex;
    gap: 6px;
    padding: 5px 0;
    border-bottom: 1px dashed #ccc;
  }

  .item:last-child {
    border-bottom: none;
  }

  .item-qty {
    font-size: 20px;
    font-weight: 900;
    min-width: 28px;
  }

  .item-info {
    flex: 1;
  }

  .item-name {
    font-size: 15px;
    font-weight: 900;
    text-transform: uppercase;
    line-height: 1.2;
  }

  .item-note {
    font-size: 11px;
    font-weight: 600;
    font-style: italic;
    text-transform: uppercase;
    color: #333;
    margin-top: 2px;
  }

  .order-note {
    margin-top: 6px;
    font-size: 13px;
    text-transform: uppercase;
    border: 2px solid #000;
    padding: 4px 6px;
  }

  @media print {
    @page {
      size: 80mm auto;
      margin: 0;
    }

    html, body {
      width: 80mm;
      max-width: 80mm;
    }

    body {
      padding: 3mm;
    }
  }
</style>
</head>

<body>
${content}

</body>
</html>
`;
}

function printViaIframe(html: string): void {
  const existing = document.getElementById("__print_iframe__");
  if (existing) existing.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "__print_iframe__";
  iframe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;border:none;visibility:hidden;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(html);
  doc.close();

  // Esperar a que carguen todos los recursos (incluyendo la imagen base64 del QR)
  iframe.contentWindow?.addEventListener("load", () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  });

  iframe.contentWindow?.addEventListener("afterprint", () => iframe.remove());
}

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("es-CO")}`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);

  return d.toLocaleString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type DetailWithNote = SaleDetailResponse & { Notes?: string };
type OrderWithNotes = Omit<SaleResponse, "Details"> & {
  Details: DetailWithNote[];
};

/** Imprime la comanda de cocina (sin precios, solo productos y cantidades) */
export function printComanda(order: OrderWithNotes, cashierName: string) {
  const totalItems = order.Details.reduce((acc, d) => acc + d.Quantity, 0);

  const lines = order.Details.map(
    (d) => `
<div class="item">
  <div class="item-qty">${d.Quantity}x</div>
  <div class="item-info">
    <div class="item-name">${d.ProductName.toUpperCase()}</div>
    ${d.Notes?.trim() ? `<div class="item-note">★ ${d.Notes.trim().toUpperCase()}</div>` : ""}
  </div>
</div>
`,
  ).join("");

  const content = `
<div class="center title">★ COMANDA ★</div>
<div class="center" style="font-size:12px; margin-top:2px;">${STORE_NAME}</div>

<div class="divider-solid"></div>

<div class="meta">PEDIDO #: ${order.Id}</div>
<div class="meta">HORA: ${formatDate(order.CreatedAt)}</div>
<div class="meta">CAJERO: ${cashierName.toUpperCase()}</div>
<div class="meta">ITEMS: ${totalItems}</div>

${
  order.Notes
    ? `<div class="order-note">⚠ NOTA: ${order.Notes.toUpperCase()}</div>`
    : ""
}

<div class="divider-solid"></div>

<div class="items">
  ${lines}
</div>

<div class="divider-solid"></div>

<div class="center" style="font-size:11px; margin-top:4px;">— PREPARAR CON CUIDADO —</div>
`;

  printViaIframe(buildComandaHtml(content));
}

/** Imprime la factura de venta con QR */
export async function printFactura(order: SaleResponse, cashierName: string) {
  const qrData = JSON.stringify({
    negocio: STORE_NAME,
    venta: order.Id,
    fecha: order.PaidAt ?? order.CreatedAt,
    cajero: cashierName,
    total: order.Total,
    productos: order.Details.map((d) => ({
      producto: d.ProductName,
      cantidad: d.Quantity,
      precio: d.UnitPrice,
      subtotal: d.Subtotal,
      nota: d.Notes ?? null,
    })),
  });

  const qrImage = await QRCode.toDataURL(qrData, {
    width: 200,
    margin: 1,
  });

  const lines = order.Details.map(
    (d) => `
<tr>
  <td class="qty">${d.Quantity}</td>

  <td class="product">
    ${d.ProductName.toUpperCase()}
    ${d.Notes ? `<div class="item-note">★ ${d.Notes.toUpperCase()}</div>` : ""}
  </td>

  <td class="price">
    ${formatMoney(d.UnitPrice)}
  </td>

  <td class="subtotal">
    ${formatMoney(d.Subtotal)}
  </td>
</tr>
`,
  ).join("");

  const totalItems = order.Details.reduce(
    (acc, item) => acc + item.Quantity,
    0,
  );

  const content = `
<div class="center title">${STORE_NAME}</div>

<div class="center subtitle">${STORE_ADDRESS}</div>
<div class="center subtitle">TEL: ${STORE_PHONE}</div>
<div class="center subtitle">${STORE_NIT}</div>

<div class="divider-solid"></div>

<div class="section-title">
  FACTURA DE VENTA
</div>

<div class="divider"></div>

<div class="meta">
  FACTURA #: ${order.Id}
</div>

<div class="meta">
  FECHA: ${formatDate(order.PaidAt ?? order.CreatedAt)}
</div>

<div class="meta">
  CAJERO: ${cashierName.toUpperCase()}
</div>

<div class="meta">
  ITEMS: ${totalItems}
</div>

${
  order.Notes
    ? `
<div class="notes">
  NOTA: ${order.Notes.toUpperCase()}
</div>
`
    : ""
}

<div class="divider-solid"></div>

<table>
  <thead>
    <tr>
      <td class="qty">CT</td>
      <td>PRODUCTO</td>
      <td class="price">P/U</td>
      <td class="subtotal">SUB</td>
    </tr>
  </thead>

  <tbody>
    ${lines}
  </tbody>
</table>

<div class="divider-solid"></div>

<div class="total-section">
  <div class="total-row">
    <span>TOTAL</span>
    <span>${formatMoney(order.Total)}</span>
  </div>
</div>

<div class="divider-solid"></div>

<div class="footer">
  <div>¡GRACIAS POR SU COMPRA!</div>
  <div>MV WOK LE DESEA UN EXCELENTE DÍA</div>
</div>

<div class="qr-container">
  <img src="${qrImage}" class="qr" />
</div>

<div class="qr-text center">
  ESCANEA PARA VALIDAR ESTA FACTURA
</div>

<div class="divider"></div>
`;

  printViaIframe(buildHtml(content));
}
