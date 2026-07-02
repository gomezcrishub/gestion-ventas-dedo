import { jsPDF } from 'jspdf';
import { Venta } from '../types';

export function generateVentaPDF(venta: Venta) {
  // Create an A4 Landscape document (297 mm width x 210 mm height)
  const doc = new jsPDF('l', 'mm', 'a4');

  const width = 297;
  const height = 210;
  const middleX = width / 2; // 148.5

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Helper function to draw a single receipt instance
  const drawReceiptHalf = (xOffset: number, labelType: 'ORIGINAL' | 'DUPLICADO') => {
    const startX = xOffset + 12;
    const endX = xOffset + 136.5;

    const totalAcumulado = (venta.articulos || []).reduce((acc, item) => acc + (item.cantidad * item.precio), 0);

    // 1. Header: ONLY "PEDIDO ENTREGADO" and the date
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('PEDIDO ENTREGADO', startX, 20);
    
    // Copy Type indicator (Original / Duplicado) in top corner
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`[ ${labelType} ]`, endX - 22, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Fecha: ${venta.fechaCreacion}`, startX, 25);
    doc.text(`ID: TRX-${venta.id.toUpperCase()}`, startX, 29);
    
    // 2. Client details (clean black and white layout)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Detalles del Cliente', startX, 39);
    
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);
    doc.line(startX, 41, endX, 41);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Cliente:', startX + 2, 46);
    
    doc.setFont('helvetica', 'bold');
    // Truncate client name if very long to prevent overlapping the total
    const maxClientChars = 24;
    const truncatedCliente = venta.cliente.length > maxClientChars
      ? venta.cliente.substring(0, maxClientChars - 2) + '..'
      : venta.cliente;
    doc.text(truncatedCliente, startX + 16, 46);
    
    // Twice as large as the client's information text (Client text is font size 9, TOTAL is font size 18)
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL: ${formatMoney(totalAcumulado)}`, endX - 2, 46, { align: 'right' });

    doc.line(startX, 49, endX, 49);

    // 3. Articles table list
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Detalle de Artículos', startX, 61);
    
    // Simple black and white header design
    doc.line(startX, 63, endX, 63);
    doc.setFontSize(8.5);
    
    doc.text('Artículo', startX + 2, 67);
    doc.text('Cant.', startX + 70, 67);
    doc.text('Pr. Unit.', startX + 90, 67);
    doc.text('Total', startX + 112, 67);
    doc.line(startX, 69, endX, 69);
    
    // List items
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    let currentY = 74;

    if (venta.articulos && venta.articulos.length > 0) {
      venta.articulos.forEach((item) => {
        const subtotal = item.cantidad * item.precio;
        
        // Truncate article name if too long for landscape half
        const cleanName = item.articulo.length > 30 
          ? item.articulo.substring(0, 28) + '..' 
          : item.articulo;

        doc.text(cleanName, startX + 2, currentY);
        doc.text(item.cantidad.toString(), startX + 70, currentY);
        doc.text(formatMoney(item.precio), startX + 90, currentY);
        doc.text(formatMoney(subtotal), startX + 112, currentY);
        
        currentY += 6;
      });
    } else {
      // Fallback
      doc.text('Venta de productos generales', startX + 2, currentY);
      doc.text('1', startX + 70, currentY);
      doc.text('0', startX + 90, currentY);
      doc.text('0', startX + 112, currentY);
      currentY += 6;
    }
    
    // Underline table bottom as a clean separator
    doc.line(startX, currentY, endX, currentY);
    currentY += 8;
    
    // Optional specifications
    if (venta.notasOptional) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('Notas adicionales:', startX, currentY);
      currentY += 4;
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const splitNotes = doc.splitTextToSize(venta.notasOptional, 120);
      doc.text(splitNotes, startX, currentY);
    }
  };

  // Draw ORIGINAL receipt on the Left (Offset = 0)
  drawReceiptHalf(0, 'ORIGINAL');

  // Draw DUPLICADO receipt on the Right (Offset = 148.5)
  drawReceiptHalf(middleX, 'DUPLICADO');

  // Draw elegant cutting dotted vertical guide down the middle
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.35);
  doc.setLineDashPattern([2.5, 2.5], 0);
  doc.line(middleX, 10, middleX, height - 10);
  
  // Cut scissors sign
  doc.setLineDashPattern([], 0);
  doc.setTextColor(100, 100, 100);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Cortar por la mitad - - - - - - - - - - - - -', middleX - 18, height - 5);

  // Trigger Save
  doc.save(`Boleta-Duplicada-TRX-${venta.id}.pdf`);
}

export function generateConsolidatedVentasPDF(selectedVentas: Venta[]) {
  if (selectedVentas.length === 0) return;

  // Create an A4 Landscape document (297 mm width x 210 mm height)
  const doc = new jsPDF('l', 'mm', 'a4');

  const width = 297;
  const height = 210;
  const middleX = width / 2; // 148.5

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Helper function to draw a single receipt instance on a page
  const drawReceiptHalf = (venta: Venta, xOffset: number, labelType: 'ORIGINAL' | 'DUPLICADO') => {
    const startX = xOffset + 12;
    const endX = xOffset + 136.5;

    const totalAcumulado = (venta.articulos || []).reduce((acc, item) => acc + (item.cantidad * item.precio), 0);

    // 1. Header: ONLY "PEDIDO ENTREGADO" and the date
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    // Draw sale number/index to keep it organized
    doc.text('PEDIDO ENTREGADO', startX, 20);
    
    // Copy Type indicator (Original / Duplicado) in top corner
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`[ ${labelType} ]`, endX - 22, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Fecha: ${venta.fechaCreacion}`, startX, 25);
    doc.text(`ID: TRX-${venta.id.toUpperCase()}`, startX, 29);
    
    // 2. Client details (clean black and white layout)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Detalles del Cliente', startX, 39);
    
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);
    doc.line(startX, 41, endX, 41);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Cliente:', startX + 2, 46);
    
    doc.setFont('helvetica', 'bold');
    // Truncate client name if very long to prevent overlapping the total
    const maxClientChars = 24;
    const truncatedCliente = (venta.cliente || '').length > maxClientChars
      ? (venta.cliente || '').substring(0, maxClientChars - 2) + '..'
      : (venta.cliente || '');
    doc.text(truncatedCliente, startX + 16, 46);
    
    // Twice as large as the client's information text
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL: ${formatMoney(totalAcumulado)}`, endX - 2, 46, { align: 'right' });

    doc.line(startX, 49, endX, 49);

    // 3. Articles table list
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Detalle de Artículos', startX, 61);
    
    // Simple black and white header design
    doc.line(startX, 63, endX, 63);
    doc.setFontSize(8.5);
    
    doc.text('Artículo', startX + 2, 67);
    doc.text('Cant.', startX + 70, 67);
    doc.text('Pr. Unit.', startX + 90, 67);
    doc.text('Total', startX + 112, 67);
    doc.line(startX, 69, endX, 69);
    
    // List items
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    let currentY = 74;

    if (venta.articulos && venta.articulos.length > 0) {
      venta.articulos.forEach((item) => {
        const subtotal = item.cantidad * item.precio;
        
        // Truncate article name if too long for landscape half
        const cleanName = (item.articulo || '').length > 30 
          ? (item.articulo || '').substring(0, 28) + '..' 
          : (item.articulo || '');

        doc.text(cleanName, startX + 2, currentY);
        doc.text((item.cantidad || 0).toString(), startX + 70, currentY);
        doc.text(formatMoney(item.precio || 0), startX + 90, currentY);
        doc.text(formatMoney(subtotal || 0), startX + 112, currentY);
        
        currentY += 6;
      });
    } else {
      doc.text('Venta de productos generales', startX + 2, currentY);
      doc.text('1', startX + 70, currentY);
      doc.text('0', startX + 90, currentY);
      doc.text('0', startX + 112, currentY);
      currentY += 6;
    }
    
    // Underline table bottom as a clean separator
    doc.line(startX, currentY, endX, currentY);
    currentY += 8;
    
    // Optional specifications
    if (venta.notasOptional) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('Notas adicionales:', startX, currentY);
      currentY += 4;
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const splitNotes = doc.splitTextToSize(venta.notasOptional, 120);
      doc.text(splitNotes, startX, currentY);
    }
  };

  selectedVentas.forEach((venta, index) => {
    // Add page for subsequent receipts
    if (index > 0) {
      doc.addPage();
    }

    // Draw ORIGINAL receipt on the Left
    drawReceiptHalf(venta, 0, 'ORIGINAL');

    // Draw DUPLICADO receipt on the Right
    drawReceiptHalf(venta, middleX, 'DUPLICADO');

    // Draw elegant cutting dotted vertical guide down the middle
    doc.setDrawColor(120, 120, 120);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([2.5, 2.5], 0);
    doc.line(middleX, 10, middleX, height - 10);
    
    // Cut scissors sign
    doc.setLineDashPattern([], 0);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Cortar por la mitad - - - - - - - - - - - - -', middleX - 18, height - 5);
  });

  // Trigger download of consolidated file
  doc.save(`Pedidos-Consolidados-${selectedVentas.length}-Ventas.pdf`);
}

export function generateResumenPDF(realizadasVentas: Venta[]) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const width = 210;
  const height = 297;
  const marginX = 15;
  let currentY = 15;

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  const checkPageBoundary = (neededHeight: number) => {
    if (currentY + neededHeight > height - 20) {
      doc.addPage();
      currentY = 20;
    }
  };

  // 1. Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 41, 59); // deep slate
  doc.text('RESUMEN DE VENTAS REALIZADAS', marginX, currentY);
  currentY += 8;

  // Underline
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(marginX, currentY, width - marginX, currentY);
  currentY += 8;

  // Calculate stats
  const totalRecaudado = realizadasVentas.reduce((acc, v) => {
    const vTotal = (v.articulos || []).reduce((sum, item) => sum + (item.cantidad * item.precio), 0);
    return acc + vTotal;
  }, 0);

  // Date range
  let fechaDesde = '-';
  let fechaHasta = '-';
  if (realizadasVentas.length > 0) {
    const dates = realizadasVentas.map(v => v.fechaCreacion).filter(Boolean).sort();
    if (dates.length > 0) {
      fechaDesde = dates[0];
      fechaHasta = dates[dates.length - 1];
    }
  }

  // Draw metadata box
  doc.setFillColor(248, 250, 252); // light slate bg
  doc.rect(marginX, currentY, width - marginX * 2, 22, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text('PERIODO DE FECHAS:', marginX + 5, currentY + 8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(`${fechaDesde}  hasta  ${fechaHasta}`, marginX + 48, currentY + 8);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('TOTAL RECAUDADO:', marginX + 5, currentY + 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(16, 185, 129); // emerald green
  doc.text(formatMoney(totalRecaudado), marginX + 48, currentY + 15);

  currentY += 30;

  // Consolidated articles
  // columns: cantidad, articulos, subtotal
  const articleSummary: { [className: string]: { cantidad: number; subtotal: number } } = {};
  realizadasVentas.forEach((venta) => {
    (venta.articulos || []).forEach((item) => {
      const name = item.articulo || 'Sin especificar';
      const cant = item.cantidad || 0;
      const price = item.precio || 0;
      if (!articleSummary[name]) {
        articleSummary[name] = { cantidad: 0, subtotal: 0 };
      }
      articleSummary[name].cantidad += cant;
      articleSummary[name].subtotal += cant * price;
    });
  });

  const sortedArticles = Object.entries(articleSummary).map(([articulo, data]) => ({
    articulo,
    ...data
  })).sort((a, b) => b.subtotal - a.subtotal);

  // Table header for consolidated articles
  checkPageBoundary(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('CONSOLIDADO DE ARTÍCULOS VENDIDOS', marginX, currentY);
  currentY += 5;

  doc.setDrawColor(148, 163, 184); // border color
  doc.setLineWidth(0.3);
  doc.line(marginX, currentY, width - marginX, currentY);
  currentY += 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CANTIDAD', marginX + 2, currentY);
  doc.text('ARTÍCULOS', marginX + 30, currentY);
  doc.text('SUBTOTAL', width - marginX - 25, currentY, { align: 'right' });
  currentY += 3;

  doc.line(marginX, currentY, width - marginX, currentY);
  currentY += 5;

  // Print consolidated articles
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  
  if (sortedArticles.length === 0) {
    doc.text('No hay artículos vendidos en las ventas realizadas.', marginX + 2, currentY);
    currentY += 6;
  } else {
    sortedArticles.forEach((item) => {
      checkPageBoundary(10);
      doc.text(item.cantidad.toString(), marginX + 2, currentY);
      doc.text(item.articulo, marginX + 30, currentY);
      doc.text(formatMoney(item.subtotal), width - marginX - 2, currentY, { align: 'right' });
      currentY += 6;
    });
  }

  currentY += 10;

  // List of sales, numbered
  // 1. Cliente: nombre
  // Monto
  // Detalle:
  // cantidad, articulo, precio unitario, subtotal
  checkPageBoundary(25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('DETALLE INDIVIDUAL DE VENTAS REALIZADAS', marginX, currentY);
  currentY += 5;

  doc.setDrawColor(148, 163, 184);
  doc.line(marginX, currentY, width - marginX, currentY);
  currentY += 8;

  realizadasVentas.forEach((venta, index) => {
    checkPageBoundary(35); // Check if we can fit client header + table header + at least one row
    
    const vTotal = (venta.articulos || []).reduce((sum, item) => sum + (item.cantidad * item.precio), 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42); // very dark
    doc.text(`${index + 1}. Cliente: ${venta.cliente}`, marginX, currentY);
    currentY += 5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Monto: ${formatMoney(vTotal)}`, marginX + 4, currentY);
    currentY += 4;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Detalle:', marginX + 4, currentY);
    currentY += 4;

    // Small table header for the single sale items
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX + 8, currentY, width - marginX - 8, currentY);
    currentY += 3;

    doc.setFont('helvetica', 'bold');
    doc.text('Cant.', marginX + 10, currentY);
    doc.text('Artículo', marginX + 25, currentY);
    doc.text('Pr. Unit.', marginX + 100, currentY);
    doc.text('Subtotal', width - marginX - 15, currentY, { align: 'right' });
    currentY += 3;

    doc.line(marginX + 8, currentY, width - marginX - 8, currentY);
    currentY += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);

    if (!venta.articulos || venta.articulos.length === 0) {
      doc.text('Sin artículos', marginX + 10, currentY);
      currentY += 5;
    } else {
      venta.articulos.forEach((item) => {
        checkPageBoundary(10);
        const sub = item.cantidad * item.precio;
        doc.text(item.cantidad.toString(), marginX + 10, currentY);
        doc.text(item.articulo, marginX + 25, currentY);
        doc.text(formatMoney(item.precio), marginX + 100, currentY);
        doc.text(formatMoney(sub), width - marginX - 10, currentY, { align: 'right' });
        currentY += 5.5;
      });
    }

    doc.line(marginX + 8, currentY, width - marginX - 8, currentY);
    currentY += 10;
  });

  const dd = String(new Date().getDate()).padStart(2, '0');
  const mm = String(new Date().getMonth() + 1).padStart(2, '0');
  const yyyy = new Date().getFullYear();
  doc.save(`Resumen-Ventas-Realizadas-${dd}-${mm}-${yyyy}.pdf`);
}
