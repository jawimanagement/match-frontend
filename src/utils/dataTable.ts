import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const flattenColumns = (cols: any[]): any[] => {
    const result: any[] = [];
    cols.forEach(col => {
        if (col.children) {
            result.push(...flattenColumns(col.children));
        } else {
            result.push(col);
        }
    });
    return result;
};

const extractTextFromJSX = (node: any): string => {
    if (node == null) return '';

    if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
    }

    if (Array.isArray(node)) {
        return node.map(extractTextFromJSX).join('');
    }

    if (typeof node === 'object' && node.props) {
        const childrenText = extractTextFromJSX(node.props.children);
        const isBlock = ['span', 'div'].includes(node.type);
        const val = isBlock ? childrenText + '\n' : childrenText;

        val.replace(/\n{2,}/g, '\n');
        return val;
    }

    return '';
};


const exportToExcel = async (columns: any[], data: any[], filename: string) => {
    // console.log({ columns, data, filename });
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Sheet1");

    const isGrouped = columns.some(col => Array.isArray(col.children));
    const flatColumns = isGrouped
        ? flattenColumns(columns)
        : columns;

    const filteredFlatColumns = flatColumns.filter(col => col?.key !== "action");

    // Handle headers
    if (isGrouped) {
        // First row: group titles
        let colIndex = 1;
        columns.forEach(col => {
            if (col?.key !== "action") {
                const children = col.children?.filter((c: any) => c.key !== "action") || [];
                const span = children.length || 1;

                const mergeBottom = !col?.children ? 2 : 1;
                worksheet.mergeCells(1, colIndex, mergeBottom, colIndex + span - 1);
                worksheet.getCell(1, colIndex).value = col.title || col.dataIndex || col.key;
                worksheet.getCell(1, colIndex).alignment = { horizontal: "center" };
                colIndex += span;
            }

        });

        // Second row: actual headers
        filteredFlatColumns.forEach((col, i) => {
            const cell = worksheet.getCell(2, i + 1);
            cell.value = col.title;
            cell.alignment = { horizontal: "center" };
            worksheet.getColumn(i + 1).width = 20;
        });
    } else {
        // Single-row headers
        filteredFlatColumns.forEach((col, i) => {
            worksheet.getCell(1, i + 1).value = col.title;
            worksheet.getColumn(i + 1).width = 20;
        });
    }

    // Add data rows
    data.forEach(row => {
        let rowData = filteredFlatColumns.map(col => {
            let val = row[col.dataIndex || col?.key] || extractTextFromJSX(col.render?.(undefined, row));
            const reg = /\n{2,}/g;

            if (typeof val === "string" && reg.test(val)) {
                val = val.replace(reg, "\n").trimEnd();
            }

            return val;
        });

        worksheet.addRow(rowData);
    });

    // Generate buffer and download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.target = "_blank";
    a.href = url;
    a.download = `${filename}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
}

const exportToPDF = async (
    columns: any[],
    data: any[],
    fileName: string,
    orientation: "p" | "l" | "portrait" | "landscape" = "portrait"
) => {
    const doc = new jsPDF(orientation);

    const isGrouped = columns.some(col => Array.isArray(col.children));
    const flatColumns = isGrouped ? flattenColumns(columns) : columns;

    const filteredColumns = flatColumns.filter(
        col => col?.key !== "checkbox" && col?.key !== "action"
    );

    const tableColumn = filteredColumns.map(col =>
        col.header?.toString?.() || col.title || col.dataIndex
    );

    const tableRows = data.map(row =>
        filteredColumns.map(col => {
            let val = row[col.dataIndex || col?.key] || extractTextFromJSX(col.render(undefined, row));

            const reg = /\n{2,}/g;
            // console.log({ reg: reg.test(val) });
            if (reg.test(val) && typeof val === "string") {
                val = val.replace(reg, "\n").trimEnd();
            }

            if (col?.cell === "currency") {
                return new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                }).format(val ?? 0);
            }

            if (col?.cell === "capitalize") {
                return typeof val === "string" ? val.charAt(0).toUpperCase() + val.slice(1) : val;
            }

            if (col?.cell === "lowercase") {
                return typeof val === "string" ? val.toLowerCase() : val;
            }

            // console.log({ val });

            return val ?? "";
        }),
    );

    const columnStyles: Record<string, any> = {};
    filteredColumns.forEach((col, i) => {
        const colKey = i.toString();

        if (col?.align) {
            columnStyles[colKey] = {
                halign: col.align, // 'left' | 'center' | 'right'
                valign: 'middle',  // vertical alignment only when align is set
            };
        }
    });

    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        styles: { fontSize: 9 },
        margin: { top: 20 },
        columnStyles,
        didParseCell: function (data) {
            if (data.section === 'head') {
                const colIndex = data.column.index;
                const col = filteredColumns[colIndex];

                if (col?.align) {
                    data.cell.styles.halign = col.align;
                    data.cell.styles.valign = 'middle';
                    data.cell.styles.fontStyle = 'bold'; // Optional: bold headers
                }
            }
        },
    });

    doc.save(fileName);
};

const dataTableUtils = {
    exportToExcel,
    exportToPDF,
}

export default dataTableUtils;