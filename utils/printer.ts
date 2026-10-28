import { Sale, StoreConfig } from '../types';
import { formatRupiah, escapeHtml } from './formatter';
import html2canvas from 'html2canvas';

// Helper to generate the inner HTML content of the receipt
export const getReceiptContent = (sale: Sale, config: StoreConfig) => {
  const saleDate = sale.createdAt && typeof sale.createdAt.toDate === 'function' 
    ? sale.createdAt.toDate() 
    : (sale.createdAt || new Date());

  const formattedDate = new Date(saleDate).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const footerLines = (config.footerMessage || '').split('\n').map(line => `<div>${escapeHtml(line)}</div>`).join('');
  
  const baseSize = config.receiptFontSize || 12;
  // Default title size is base + 4 if not set, or at least base + 2
  const titleSize = config.receiptTitleFontSize || (baseSize + 4);
  const totalSize = baseSize + 2;
  const smallSize = Math.max(8, baseSize - 2);
  const logoWidth = config.logoWidth || 80;

  const logoHtml = config.logoUrl 
    ? `<div class="center" style="margin-bottom: 5px;"><img src="${config.logoUrl}" alt="Logo" style="width: ${logoWidth}px; height: auto;" /></div>` 
    : '';

  return `
    <div class="header center">
      ${logoHtml}
      <div class="bold" style="font-size: ${titleSize}px;">${escapeHtml(config.name)}</div>
      <div>${escapeHtml(config.address)}</div>
      <div>${escapeHtml(config.phone)}</div>
    </div>

    <div>No: ${escapeHtml(sale.receiptNumber || (sale.id ? sale.id.slice(0,8) : '-'))}</div>
    <div>Tgl: ${formattedDate}</div>
    <div>Cust: ${escapeHtml(sale.customerName || 'Umum')}</div>

    <table class="items">
      ${sale.items.map(it => {
        // Updated logic: Handle people count
        const people = it.people || 1;
        const totalItemPrice = it.price * it.qty * people;
        
        let qtyDisplay = `${it.qty} x`;
        if (people > 1) {
            qtyDisplay = `${it.qty} x ${people}org x`;
        }

        return `
        <tr>
          <td colspan="2" class="bold">${escapeHtml(it.name)}</td>
        </tr>
        <tr>
          <td>${qtyDisplay} ${formatRupiah(it.price)}</td>
          <td class="right">${formatRupiah(totalItemPrice)}</td>
        </tr>
        ${it.discount ? `
        <tr>
          <td>Disc</td>
          <td class="right">-${formatRupiah(it.discount)}</td>
        </tr>
        ` : ''}
      `}).join('')}
    </table>

    <div class="summary">
      <div class="summary-row">
        <span>Subtotal</span>
        <span>${formatRupiah(sale.subtotal)}</span>
      </div>
      ${sale.discountTotal > 0 ? `
      <div class="summary-row">
        <span>Total Diskon</span>
        <span>-${formatRupiah(sale.discountTotal)}</span>
      </div>
      ` : ''}
      <div class="summary-row bold" style="font-size: ${totalSize}px; margin-top: 4px;">
        <span>TOTAL</span>
        <span>${formatRupiah(sale.total)}</span>
      </div>
    </div>

    <div class="payment-info">
      <div class="summary-row">
        <span>Bayar (${sale.paymentMethod})</span>
        <span>${formatRupiah(sale.amountPaid)}</span>
      </div>
       <div class="summary-row">
        <span>Status</span>
        <span class="bold">${sale.status}</span>
      </div>
       ${sale.amountPaid < sale.total ? `
       <div class="summary-row">
        <span>Sisa Tagihan</span>
        <span>${formatRupiah(sale.total - sale.amountPaid)}</span>
      </div>
       ` : ''}
       ${sale.amountPaid > sale.total ? `
       <div class="summary-row">
        <span>Kembali</span>
        <span>${formatRupiah(sale.amountPaid - sale.total)}</span>
      </div>
       ` : ''}
    </div>

    ${sale.note && sale.note.trim() ? `
    <div class="transaction-note" style="margin-top: 8px; border-top: 1px dashed #000; padding-top: 6px; text-align: left; font-size: ${smallSize}px; word-break: break-word; white-space: normal; line-height: 1.35;">
      <div class="bold" style="font-size: ${smallSize}px; margin-bottom: 2px;">CATATAN:</div>
      <div>${escapeHtml(sale.note.trim())}</div>
    </div>
    ` : ''}

    <div class="footer">
      ${footerLines || 'Terima kasih atas kunjungan Anda.'}
    </div>
  `;
};

// CSS Styles for both Print and JPG
export const getReceiptStyles = (config?: StoreConfig) => {
  const font = config?.receiptFont || "'Courier New', Courier, monospace";
  const baseSize = config?.receiptFontSize || 12;
  const smallSize = Math.max(8, baseSize - 2);

  return `
  body { 
    font-family: ${font}; 
    font-size: ${baseSize}px;
    color: #000;
    background: #fff;
    padding: 10px;
    width: 280px; 
  }
  .container { width: 100%; }
  .center { text-align: center; }
  .right { text-align: right; }
  .bold { font-weight: bold; }
  .header { margin-bottom: 10px; border-bottom: 1px dashed #000; padding-bottom: 5px; }
  .footer { margin-top: 10px; border-top: 1px dashed #000; padding-top: 5px; text-align: center; font-size: ${smallSize}px; }
  .items { width: 100%; border-collapse: collapse; margin-top: 5px; }
  .items td { padding: 2px 0; vertical-align: top; }
  .item-note { font-size: ${smallSize}px; font-style: italic; color: #333; word-break: break-word; white-space: normal; line-height: 1.3; padding: 1px 0 2px 0; }
  .transaction-note { margin-top: 8px; border-top: 1px dashed #000; padding-top: 6px; text-align: left; font-size: ${smallSize}px; word-break: break-word; white-space: normal; line-height: 1.35; }
  .summary { margin-top: 8px; border-top: 1px dashed #000; padding-top: 5px; }
  .summary-row { display: flex; justify-content: space-between; margin-bottom: 2px; }
  .payment-info { margin-top: 8px; border-top: 1px dotted #000; padding-top: 5px; }
  img { max-width: 100%; height: auto; display: inline-block; }
`;
};

export const printReceipt = (sale: Sale, config: StoreConfig) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Struk-${sale.id ? sale.id.slice(0, 8) : 'Transaksi'}</title>
      <meta charset="utf-8" />
      <style>
        @media print {
          @page { size: 58mm auto; margin: 0; }
          body { width: 58mm; margin: 0; padding: 0; }
        }
        ${getReceiptStyles(config)}
      </style>
    </head>
    <body>
      <div class="container">
        ${getReceiptContent(sale, config)}
      </div>
    </body>
    </html>
  `;

  // Try opening print popup window
  let popup: Window | null = null;
  try {
    popup = window.open('', '_blank', 'height=600,width=450');
  } catch (e) {
    popup = null;
  }

  if (popup && !popup.closed) {
    try {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      setTimeout(() => {
        popup?.print();
        popup?.close();
      }, 300);
      return;
    } catch (err) {
      console.warn("Popup print failed, falling back to hidden iframe:", err);
    }
  }

  // Fallback to hidden iframe (prevents popup blocker in iframe environments)
  let iframe = document.getElementById('print-receipt-hidden-iframe') as HTMLIFrameElement;
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'print-receipt-hidden-iframe';
    Object.assign(iframe.style, {
      position: 'fixed',
      right: '0',
      bottom: '0',
      width: '0px',
      height: '0px',
      border: '0',
      visibility: 'hidden',
    });
    document.body.appendChild(iframe);
  }

  const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
  if (iframeDoc) {
    iframeDoc.open();
    iframeDoc.write(html);
    iframeDoc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 300);
  }
};

export const exportReceiptJpgFile = async (
  sale: Sale, 
  config: StoreConfig, 
  elementId?: string
): Promise<{ file: File; filename: string; dataUrl: string; objectUrl: string }> => {
  let elementToCapture = elementId ? document.getElementById(elementId) : null;
  let tempContainer: HTMLElement | null = null;

  if (!elementToCapture) {
    tempContainer = document.createElement('div');
    tempContainer.className = 'receipt-thermal-capture';
    tempContainer.innerHTML = `
      <style>
        .receipt-thermal-capture { 
          font-family: ${config?.receiptFont || "'Courier New', Courier, monospace"}; 
          font-size: ${config?.receiptFontSize || 12}px; 
          color: #000; 
          background: #fff; 
          padding: 16px; 
          width: 300px; 
        }
        ${getReceiptStyles(config).replace(/body/g, '.receipt-thermal-capture')}
      </style>
      ${getReceiptContent(sale, config)}
    `;
    Object.assign(tempContainer.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: '300px',
      padding: '16px',
      backgroundColor: '#ffffff',
      color: '#000000',
      zIndex: '999999',
      opacity: '0.99',
      pointerEvents: 'none'
    });
    document.body.appendChild(tempContainer);
    elementToCapture = tempContainer;
  }

  try {
    const canvas = await html2canvas(elementToCapture, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    
    // Convert dataUrl to Blob
    const response = await fetch(dataUrl);
    const blob = await response.blob();

    const safeName = (sale.customerName || 'Pelanggan').replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `Struk-${safeName}-${sale.id ? sale.id.slice(0, 8) : Date.now()}.jpg`;
    
    const file = new File([blob], filename, { type: 'image/jpeg' });
    const objectUrl = URL.createObjectURL(blob);

    // 1. Save / Download file to user storage
    const link = document.createElement('a');
    link.download = filename;
    link.href = objectUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return { file, filename, dataUrl, objectUrl };
  } catch (error) {
    console.error("Error generating JPG receipt:", error);
    throw new Error(error instanceof Error ? error.message : "Gagal memproses gambar JPG.");
  } finally {
    if (tempContainer && document.body.contains(tempContainer)) {
      document.body.removeChild(tempContainer);
    }
  }
};

export const downloadReceiptAsJpg = async (sale: Sale, config: StoreConfig, elementId?: string) => {
  try {
    await exportReceiptJpgFile(sale, config, elementId);
  } catch (err) {
    alert("Gagal mengunduh JPG: " + (err instanceof Error ? err.message : String(err)));
  }
};