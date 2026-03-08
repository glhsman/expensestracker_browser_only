export async function exportToPDF(data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

    const accentPurple = [139, 92, 246];
    const textSecondary = [156, 163, 175];
    const incomeGreen = [16, 185, 129];
    const expenseRed = [239, 68, 68];

    // --- Header ---
    doc.setFontSize(26);
    doc.setTextColor(accentPurple[0], accentPurple[1], accentPurple[2]);
    doc.text("SpendWise", 15, 25);

    doc.setFontSize(10);
    doc.setTextColor(textSecondary[0], textSecondary[1], textSecondary[2]);
    const dateStr = new Date().toLocaleDateString('de-DE', {
        year: 'numeric', month: 'long', day: 'numeric'
    });
    doc.text(`Finanzbericht vom ${dateStr}`, 150, 25);

    doc.setDrawColor(230);
    doc.line(15, 32, 195, 32);

    // --- Summary Stats ---
    doc.setFontSize(16);
    doc.setTextColor(50);
    doc.text("Zusammenfassung", 15, 45);

    const summaryData = [
        ["Gesamteinnahmen", `+${data.totalIncome.toFixed(2)} €`],
        ["Gesamtausgaben", `-${data.totalExpenses.toFixed(2)} €`],
        ["Aktueller Saldo", `${data.balance.toFixed(2)} €`]
    ];

    doc.autoTable({
        startY: 50,
        head: [['Bezeichnung', 'Betrag']],
        body: summaryData,
        theme: 'striped',
        headStyles: { fillColor: accentPurple, fontStyle: 'bold' },
        styles: { fontSize: 11, cellPadding: 5 },
        columnStyles: { 1: { halign: 'right' } },
        didParseCell: function (cellData) {
            if (cellData.row.index === 0 && cellData.column.index === 1) cellData.cell.styles.textColor = incomeGreen;
            if (cellData.row.index === 1 && cellData.column.index === 1) cellData.cell.styles.textColor = expenseRed;
        }
    });

    // --- Transactions List ---
    const listStartY = doc.lastAutoTable.finalY + 15;

    // Check if we need a new page
    if (listStartY > 220) doc.addPage();

    doc.setFontSize(16);
    doc.setTextColor(50);
    doc.text("Transaktionsdetails", 15, listStartY);

    const tableData = data.transactions.map(t => [
        t.date,
        t.title,
        t.category,
        `${t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)} €`
    ]);

    doc.autoTable({
        startY: listStartY + 10,
        head: [['Datum', 'Titel', 'Kategorie', 'Betrag']],
        body: tableData,
        headStyles: { fillColor: [75, 85, 99] },
        styles: { fontSize: 9 },
        columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } },
        didParseCell: function (cellData) {
            if (cellData.section === 'body' && cellData.column.index === 3) {
                const text = cellData.cell.raw;
                if (text.startsWith('+')) cellData.cell.styles.textColor = incomeGreen;
                if (text.startsWith('-')) cellData.cell.styles.textColor = expenseRed;
            }
        }
    });

    // --- Save Logic ---
    try {
        const fileName = `SpendWise_Bericht_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);
        return true;
    } catch (err) {
        console.error("PDF Export failed:", err);
        return false;
    }
}

