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

  const footerLines = (config.footerMessage || '').trim()
    ? (config.footerMessage || '').split('\n').filter(Boolean).map(line => `<div>${escapeHtml(line)}</div>`).join('')
    : '<div>Terima kasih atas kunjungan Anda.</div><div>Simpan struk ini sebagai bukti pembayaran.</div>';
  
  const baseSize = config.receiptFontSize || 13;
  const titleSize = config.receiptTitleFontSize || (baseSize + 5);
  const totalSize = baseSize + 6;
  const smallSize = Math.max(10, baseSize - 2);
  const logoWidth = config.logoWidth || 80;

  const logoHtml = config.logoUrl 
    ? `<div class="center" style="margin-bottom: 8px; text-align: center;"><img src="${config.logoUrl}" alt="Logo" style="width: ${logoWidth}px; max-width: 90%; height: auto; object-fit: contain; display: inline-block; margin: 0 auto;" /></div>` 
    : '';

  const paymentLabel = sale.paymentMethod === 'Cash' ? 'Tunai' : (sale.paymentMethod || 'Tunai');
  const isLunas = (sale.status || '').trim().toLowerCase() === 'lunas';
  const statusLabel = isLunas ? 'LUNAS' : 'BELUM LUNAS';

  return `
    <div class="header center">
      ${logoHtml}
      <div class="brand-title">SEVEN PHOTOGRAPHY</div>
      <div class="studio-name" style="font-size: ${titleSize}px;">${escapeHtml(config.name)}</div>
      <div class="studio-meta" style="font-size: ${smallSize}px;">${escapeHtml(config.address)}</div>
      <div class="studio-meta" style="font-size: ${smallSize}px;">${escapeHtml(config.phone)}</div>
    </div>

    <div class="trx-info">
      <div class="trx-row bold">No. Nota: ${escapeHtml(sale.receiptNumber || (sale.id ? sale.id.slice(0,8) : '-'))}</div>
      <div class="trx-row">${formattedDate}</div>
      <div class="trx-row">Pelanggan: ${escapeHtml(sale.customerName || 'Umum')}</div>
    </div>

    <div class="items-list">
      ${sale.items.map(it => {
        const people = it.people || 1;
        const totalItemPrice = it.price * it.qty * people;
        const unitLabel = it.type ? it.type.toLowerCase() : 'item';
        const qtyDisplay = people > 1
          ? `${it.qty} ${escapeHtml(unitLabel)} (${people} org)`
          : `${it.qty} ${escapeHtml(unitLabel)}`;

        return `
        <div class="receipt-item">
          <div class="item-name">${escapeHtml(it.name)}</div>
          <div class="item-detail-row">
            <span class="item-qty" style="font-size: ${smallSize}px;">${qtyDisplay}</span>
            <span class="item-price">${formatRupiah(totalItemPrice)}</span>
          </div>
          ${it.discount ? `
          <div class="item-discount-row" style="font-size: ${smallSize}px;">
            <span>Diskon</span>
            <span>-${formatRupiah(it.discount)}</span>
          </div>
          ` : ''}
        </div>
      `}).join('')}
    </div>

    <div class="summary">
      ${sale.discountTotal > 0 ? `
      <div class="summary-row muted" style="font-size: ${smallSize}px;">
        <span>Subtotal</span>
        <span>${formatRupiah(sale.subtotal)}</span>
      </div>
      <div class="summary-row discount" style="font-size: ${smallSize}px;">
        <span>Total Diskon</span>
        <span>-${formatRupiah(sale.discountTotal)}</span>
      </div>
      ` : ''}
      <div class="summary-row total-row">
        <span class="bold">TOTAL</span>
        <span class="bold" style="font-size: ${totalSize}px;">${formatRupiah(sale.total)}</span>
      </div>
    </div>

    <div class="payment-info">
      <div class="summary-row">
        <span class="muted">Pembayaran</span>
        <span>${escapeHtml(paymentLabel)}</span>
      </div>
      <div class="summary-row" style="align-items: center; margin-top: 6px;">
        <span class="bold">Status</span>
        <span class="status-badge ${isLunas ? 'status-lunas' : 'status-unpaid'}">${statusLabel}</span>
      </div>
      ${sale.amountPaid < sale.total ? `
      <div class="summary-row" style="margin-top: 6px; font-size: ${smallSize}px;">
        <span class="muted">Sisa Tagihan</span>
        <span class="bold">${formatRupiah(sale.total - sale.amountPaid)}</span>
      </div>
      ` : ''}
      ${sale.amountPaid > sale.total ? `
      <div class="summary-row" style="margin-top: 6px; font-size: ${smallSize}px;">
        <span class="muted">Kembali</span>
        <span>${formatRupiah(sale.amountPaid - sale.total)}</span>
      </div>
      ` : ''}
    </div>

    ${sale.note && sale.note.trim() ? `
    <div class="transaction-note" style="font-size: ${smallSize}px;">
      <div class="bold" style="margin-bottom: 2px;">CATATAN:</div>
      <div>${escapeHtml(sale.note.trim())}</div>
    </div>
    ` : ''}

    <div class="footer" style="font-size: ${smallSize}px;">
      ${footerLines}
    </div>
  `;
};

// CSS Styles for both Print and JPG
export const getReceiptStyles = (config?: StoreConfig) => {
  const font = config?.receiptFont || "'Inter', 'Segoe UI', Arial, sans-serif";
  const baseSize = config?.receiptFontSize || 13;
  const smallSize = Math.max(10, baseSize - 2);

  return `
  body { 
    font-family: ${font}; 
    font-size: ${baseSize}px;
    color: #111827;
    background: #fff;
    padding: 16px;
    width: 300px;
    line-height: 1.45;
  }
  .container { width: 100%; }
  .center { text-align: center; }
  .right { text-align: right; }
  .bold { font-weight: 700; }
  .muted { color: #6b7280; }
  .header { margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; }
  .brand-title { font-size: 11px; font-weight: 700; letter-spacing: 0.05em; color: #111827; text-transform: uppercase; margin-bottom: 2px; }
  .studio-name { font-weight: 700; color: #111827; margin-bottom: 3px; line-height: 1.25; }
  .studio-meta { color: #6b7280; line-height: 1.4; }
  .trx-info { margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; }
  .trx-row { margin-bottom: 4px; color: #111827; }
  .trx-row:last-child { margin-bottom: 0; }
  .items-list { margin-bottom: 10px; }
  .receipt-item { margin-bottom: 12px; }
  .receipt-item:last-child { margin-bottom: 4px; }
  .item-name { font-weight: 700; color: #111827; margin-bottom: 3px; word-break: break-word; }
  .item-detail-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .item-qty { color: #6b7280; }
  .item-price { font-weight: 700; color: #111827; text-align: right; white-space: nowrap; }
  .item-discount-row { display: flex; justify-content: space-between; color: #dc2626; margin-top: 2px; }
  .summary { margin-top: 10px; border-top: 1px solid #e5e7eb; padding-top: 12px; }
  .summary-row { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; gap: 8px; }
  .summary-row.discount { color: #dc2626; }
  .total-row { align-items: center; margin-top: 2px; margin-bottom: 0; }
  .payment-info { margin-top: 12px; border-top: 1px solid #e5e7eb; padding-top: 12px; }
  .status-badge { display: inline-block; padding: 2px 10px; border-radius: 9999px; font-size: 11px; font-weight: 700; letter-spacing: 0.03em; }
  .status-lunas { background-color: #dcfce7; color: #15803d; }
  .status-unpaid { background-color: #fef3c7; color: #b45309; }
  .transaction-note { margin-top: 12px; border-top: 1px solid #e5e7eb; padding-top: 10px; text-align: left; word-break: break-word; white-space: normal; line-height: 1.4; color: #374151; }
  .footer { margin-top: 14px; border-top: 1px solid #e5e7eb; padding-top: 12px; text-align: center; font-size: ${smallSize}px; color: #4b5563; line-height: 1.5; }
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

// Helper to format clean receipt filename following standard: nota-0J-000010.jpg
export const getReceiptFilename = (sale: Sale): string => {
  const rawId = sale.receiptNumber || (sale.id ? sale.id.slice(0, 10) : 'transaksi');
  const cleanId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `nota-${cleanId}.jpg`;
};

// Wait for all images inside container (e.g. logo) to finish loading before export
export const waitForImagesToLoad = async (container: HTMLElement): Promise<void> => {
  const images = Array.from(container.querySelectorAll('img'));
  if (images.length === 0) return;

  await Promise.all(
    images.map((img) => {
      if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        let isDone = false;
        const done = () => {
          if (!isDone) {
            isDone = true;
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          }
        };
        img.addEventListener('load', done);
        img.addEventListener('error', done);
        setTimeout(done, 2000); // 2s maximum wait per image
      });
    })
  );
};

export const exportReceiptJpgFile = async (
  sale: Sale, 
  config: StoreConfig, 
  elementId?: string
): Promise<{ file: File; filename: string; dataUrl: string; blob: Blob }> => {
  const filename = getReceiptFilename(sale);
  let elementToCapture = elementId ? document.getElementById(elementId) : null;
  if (!elementToCapture) {
    elementToCapture = document.getElementById('receipt-thermal-preview') 
      || document.getElementById('receipt-thermal-preview-history')
      || (document.querySelector('.receipt-preview') as HTMLElement | null);
  }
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
          box-sizing: border-box;
        }
        ${getReceiptStyles(config).replace(/body/g, '.receipt-thermal-capture')}
      </style>
      <div class="receipt-inner">
        ${getReceiptContent(sale, config)}
      </div>
    `;
    Object.assign(tempContainer.style, {
      position: 'fixed',
      left: '-9999px',
      top: '0',
      width: '300px',
      backgroundColor: '#ffffff',
      color: '#000000',
      zIndex: '-1',
      opacity: '1',
      pointerEvents: 'none'
    });
    document.body.appendChild(tempContainer);
    elementToCapture = tempContainer;
  }

  try {
    // 1. Wait for all images inside receipt (like logo) to be fully loaded
    await waitForImagesToLoad(elementToCapture);

    // 2. Render with html2canvas with scale 3 for crisp high-quality receipt
    const canvas = await html2canvas(elementToCapture, {
      scale: 3,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error('Canvas render kosong atau elemen nota tidak memiliki dimensi yang valid.');
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    
    // Convert dataUrl to Blob
    const response = await fetch(dataUrl);
    const blob = await response.blob();

    if (!blob || blob.size === 0) {
      throw new Error('Gagal menghasilkan data gambar blob yang valid.');
    }
    
    const file = new File([blob], filename, { type: 'image/jpeg' });

    return { file, filename, dataUrl, blob };
  } catch (error) {
    console.error("Error generating JPG receipt:", error);
    throw new Error(error instanceof Error ? error.message : "Gagal memproses gambar JPG.");
  } finally {
    if (tempContainer && document.body.contains(tempContainer)) {
      document.body.removeChild(tempContainer);
    }
  }
};

export const downloadReceiptAsJpg = async (
  sale: Sale, 
  config: StoreConfig, 
  elementId?: string
): Promise<{ success: boolean; filename: string; message: string }> => {
  const { filename, dataUrl, blob } = await exportReceiptJpgFile(sale, config, elementId);

  // Check if running on Android Native (Capacitor)
  const cap = (window as any).Capacitor;
  const isNative = cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform();

  if (isNative && cap?.Plugins?.PrintBridge) {
    try {
      await cap.Plugins.PrintBridge.saveImageToGallery({
        base64: dataUrl,
        filename: filename
      });
      return {
        success: true,
        filename,
        message: `Nota ${filename} berhasil disimpan ke galeri/penyimpanan perangkat.`
      };
    } catch (bridgeErr) {
      console.warn("Native bridge saveImageToGallery failed, falling back to web download:", bridgeErr);
    }
  }

  // Web Browser environment (Desktop & Mobile Browser)
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.style.display = 'none';
    link.download = filename;
    link.href = objectUrl;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      URL.revokeObjectURL(objectUrl);
    }, 1500);

    return {
      success: true,
      filename,
      message: `Berkas ${filename} berhasil dibuat dan unduhan dimulai.`
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw new Error("Gagal memicu unduhan browser: " + (err instanceof Error ? err.message : String(err)));
  }
};

export const launchPrintApp = async (
  sale: Sale,
  config: StoreConfig,
  appId: string,
  elementId?: string
): Promise<{ success: boolean; message: string; needInstall?: boolean }> => {
  const { file, filename, dataUrl } = await exportReceiptJpgFile(sale, config, elementId);

  const cap = (window as any).Capacitor;
  const isNative = cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform();

  // 1. Android Native (Capacitor APK)
  if (isNative && cap?.Plugins?.PrintBridge) {
    if (appId === 'rawbt') {
      const res = await cap.Plugins.PrintBridge.openWithPrintApp({
        base64: dataUrl,
        filename: filename,
        targetPackage: 'ru.a402d.rawbtprinter'
      });
      if (res && res.installed === false) {
        return {
          success: false,
          needInstall: true,
          message: 'Aplikasi RawBT Print Service belum terpasang pada perangkat ini.'
        };
      }
      return {
        success: true,
        message: 'Aplikasi RawBT berhasil dibuka untuk mencetak nota.'
      };
    } else if (appId === 'native_gallery') {
      await cap.Plugins.PrintBridge.saveImageToGallery({
        base64: dataUrl,
        filename: filename
      });
      return {
        success: true,
        message: `Nota ${filename} berhasil disimpan ke galeri perangkat.`
      };
    } else {
      // Default: Android System Chooser
      await cap.Plugins.PrintBridge.openWithPrintApp({
        base64: dataUrl,
        filename: filename,
        targetPackage: ''
      });
      return {
        success: true,
        message: 'Lembar pilihan aplikasi cetak sistem berhasil dibuka.'
      };
    }
  }

  // 2. Web Browser
  const isAndroidWeb = /Android/i.test(navigator.userAgent);

  if (appId === 'rawbt') {
    if (!isAndroidWeb) {
      return {
        success: false,
        message: 'Aplikasi RawBT Print Service adalah aplikasi khusus sistem operasi Android. Pada komputer desktop, silakan gunakan tombol "Cetak Nota" atau "Download JPG".'
      };
    }

    // Android Web: launch via intent with Google Play fallback
    const encodedData = encodeURIComponent(dataUrl);
    const intentUrl = `intent:${encodedData}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dru.a402d.rawbtprinter;end`;
    
    try {
      window.location.href = intentUrl;
      return {
        success: true,
        message: 'Memanggil aplikasi RawBT...'
      };
    } catch {
      window.location.href = `rawbt:${dataUrl}`;
      return {
        success: true,
        message: 'Membuka RawBT via protokol rawbt:...'
      };
    }
  }

  if (appId === 'system_print_chooser' || appId === 'share') {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: filename,
          text: `Struk transaksi ${filename}`
        });
        return {
          success: true,
          message: 'Nota berhasil dibagikan ke aplikasi pencetakan.'
        };
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return { success: false, message: 'Pemilihan aplikasi dibatalkan.' };
        }
        throw err;
      }
    }
  }

  if (appId === 'native_gallery') {
    const res = await downloadReceiptAsJpg(sale, config, elementId);
    return {
      success: true,
      message: res.message
    };
  }

  // Desktop Web Fallback
  return {
    success: false,
    message: 'Fitur pemanggilan aplikasi native ditujukan untuk perangkat Android. Pada browser desktop, gunakan tombol "Cetak Nota" untuk mencetak langsung ke printer atau "Download JPG".'
  };
};

// ==========================================
// BLUETOOTH THERMAL & RAWBT PRINTING ENGINE
// ==========================================

export const generateEscPosReceipt = (sale: Sale, config: StoreConfig, lineWidth = 32): Uint8Array => {
  const encoder = new TextEncoder();
  const chunks: number[] = [];

  const addBytes = (...bytes: number[]) => {
    chunks.push(...bytes);
  };

  const addText = (text: string) => {
    const encoded = encoder.encode(text);
    for (let i = 0; i < encoded.length; i++) {
      chunks.push(encoded[i]);
    }
  };

  const padRow = (left: string, right: string, width = lineWidth) => {
    const space = width - left.length - right.length;
    if (space < 1) {
      return left.slice(0, Math.max(0, width - right.length - 1)) + ' ' + right;
    }
    return left + ' '.repeat(space) + right;
  };

  // Init printer
  addBytes(0x1B, 0x40); // ESC @ (Reset)

  // Align Center
  addBytes(0x1B, 0x61, 0x01);
  // Double size for store title
  addBytes(0x1D, 0x21, 0x11);
  addText((config.name || 'SEVEN STUDIO POS') + '\n');
  addBytes(0x1D, 0x21, 0x00); // Normal size
  
  if (config.address) addText(config.address + '\n');
  if (config.phone) addText(config.phone + '\n');
  addText('-'.repeat(lineWidth) + '\n');

  // Align Left
  addBytes(0x1B, 0x61, 0x00);
  const saleDate = sale.createdAt && typeof sale.createdAt.toDate === 'function' 
    ? sale.createdAt.toDate() 
    : (sale.createdAt || new Date());
  const formattedDate = new Date(saleDate).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  
  addText(`No: ${sale.receiptNumber || (sale.id ? sale.id.slice(0, 8) : '-')}\n`);
  addText(`Tgl: ${formattedDate}\n`);
  addText(`Cust: ${sale.customerName || 'Umum'}\n`);
  addText('-'.repeat(lineWidth) + '\n');

  // Items
  for (const it of sale.items) {
    const people = it.people || 1;
    const totalItemPrice = it.price * it.qty * people;
    addBytes(0x1B, 0x45, 0x01); // Bold on
    addText(it.name + '\n');
    addBytes(0x1B, 0x45, 0x00); // Bold off

    let qtyDisplay = `${it.qty}x`;
    if (people > 1) {
      qtyDisplay = `${it.qty}x${people}org`;
    }
    const left = `  ${qtyDisplay} ${formatRupiah(it.price)}`;
    const right = formatRupiah(totalItemPrice);
    addText(padRow(left, right, lineWidth) + '\n');

    if (it.discount) {
      addText(padRow('  Disc', `-${formatRupiah(it.discount)}`, lineWidth) + '\n');
    }
  }
  addText('-'.repeat(lineWidth) + '\n');

  // Summary
  addText(padRow('Subtotal', formatRupiah(sale.subtotal), lineWidth) + '\n');
  if (sale.discountTotal > 0) {
    addText(padRow('Total Diskon', `-${formatRupiah(sale.discountTotal)}`, lineWidth) + '\n');
  }
  addBytes(0x1B, 0x45, 0x01); // Bold on
  addText(padRow('TOTAL', formatRupiah(sale.total), lineWidth) + '\n');
  addBytes(0x1B, 0x45, 0x00); // Bold off

  addText('.'.repeat(lineWidth) + '\n');
  addText(padRow(`Bayar (${sale.paymentMethod})`, formatRupiah(sale.amountPaid), lineWidth) + '\n');
  addText(padRow('Status', sale.status, lineWidth) + '\n');

  if (sale.amountPaid > sale.total) {
    addText(padRow('Kembali', formatRupiah(sale.amountPaid - sale.total), lineWidth) + '\n');
  } else if (sale.amountPaid < sale.total) {
    addText(padRow('Sisa Tagihan', formatRupiah(sale.total - sale.amountPaid), lineWidth) + '\n');
  }

  if (sale.note && sale.note.trim()) {
    addText('-'.repeat(lineWidth) + '\n');
    addText(`Catatan:\n${sale.note.trim()}\n`);
  }

  // Footer
  addBytes(0x1B, 0x61, 0x01); // Align center
  addText('-'.repeat(lineWidth) + '\n');
  const footerLines = (config.footerMessage || 'Terima kasih atas kunjungan Anda.').split('\n');
  for (const line of footerLines) {
    if (line.trim()) addText(line.trim() + '\n');
  }

  // Feed & paper cut
  addText('\n\n\n\n');
  addBytes(0x1D, 0x56, 0x42, 0x00); // Cut paper (if supported)

  return new Uint8Array(chunks);
};

export const printViaRawBt = async (
  sale: Sale, 
  config: StoreConfig, 
  elementId?: string
): Promise<void> => {
  // 1. Generate high-resolution thermal JPG
  const { dataUrl } = await exportReceiptJpgFile(sale, config, elementId);
  
  // 2. Prepare intent URL for Android RawBT app
  // RawBT supports direct scheme: rawbt:data:image/jpeg;base64,...
  // and intent fallback to Google Play Store if not installed
  const encodedData = encodeURIComponent(dataUrl);
  const intentUrl = `intent:${encodedData}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dru.a402d.rawbtprinter;end`;
  
  // Attempt intent trigger
  try {
    window.location.href = intentUrl;
  } catch {
    // Fallback directly to rawbt protocol
    window.location.href = `rawbt:${dataUrl}`;
  }
};

export const printViaWebBluetooth = async (sale: Sale, config: StoreConfig): Promise<boolean> => {
  const nav = navigator as any;
  if (!nav.bluetooth) {
    throw new Error('Web Bluetooth tidak didukung pada browser ini. Disarankan menggunakan Google Chrome di Android atau PC.');
  }

  // Common Bluetooth Low Energy (BLE) thermal printer service UUIDs
  const serviceUUIDs = [
    '000018f0-0000-1000-8000-00805f9b34fb', // Standard POS BLE
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // POS-58/80
    '49535343-fe7d-4ae5-8fa9-9fafd205e455', // Microchip ISSC Transparent
    '0000e0ff-0000-1000-8000-00805f9b34fb',
    '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000ffff-0000-1000-8000-00805f9b34fb',
  ];

  let device: any;
  try {
    device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: serviceUUIDs
    });
  } catch (err: any) {
    if (err?.name === 'NotFoundError') {
      return false; // User dismissed Bluetooth device picker
    }
    throw err;
  }

  if (!device || !device.gatt) {
    throw new Error('GATT server tidak ditemukan pada perangkat Bluetooth ini.');
  }

  const server = await device.gatt.connect();

  let writeChar: any = null;

  // Search through known printer services
  for (const sUuid of serviceUUIDs) {
    try {
      const service = await server.getPrimaryService(sUuid);
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties.write || char.properties.writeWithoutResponse) {
          writeChar = char;
          break;
        }
      }
      if (writeChar) break;
    } catch {
      // Continue searching next service
    }
  }

  if (!writeChar) {
    throw new Error('Karakteristik penulisan (write characteristic) printer Bluetooth tidak ditemukan.');
  }

  const escPosData = generateEscPosReceipt(sale, config);

  // Send chunks to prevent BLE buffer overflow
  const chunkSize = 100;
  for (let i = 0; i < escPosData.length; i += chunkSize) {
    const chunk = escPosData.slice(i, i + chunkSize);
    if (writeChar.properties.writeWithoutResponse) {
      await writeChar.writeValueWithoutResponse(chunk);
    } else {
      await writeChar.writeValueWithResponse(chunk);
    }
    await new Promise(r => setTimeout(r, 20));
  }

  setTimeout(() => {
    try {
      device.gatt?.disconnect();
    } catch {
      // Disconnect ignore
    }
  }, 1000);

  return true;
};