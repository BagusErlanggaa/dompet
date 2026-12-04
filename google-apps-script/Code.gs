function doGet(e) {
    if (e && e.parameter && e.parameter.action === 'list') {
        return ContentService.createTextOutput(
            JSON.stringify({
                ok: true,
                transactions: getAllTransactionsForApi(),
                wallets: getAllWalletsForApi()
            })
        ).setMimeType(ContentService.MimeType.JSON);
    }

    return HtmlService.createTemplateFromFile('index')
        .evaluate()
        .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
        .setTitle('Catat Uang');
}

function doPost(e) {
    try {
        var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
        var action = body.action || 'add';

        if (action === 'add') {
            var res = addTransactionWithId(
                body.id,
                body.type,
                body.amount,
                body.description,
                body.date
            );
            return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(
                ContentService.MimeType.JSON
            );
        }

        if (action === 'edit') {
            var editRes = editTransaction(
                body.id,
                body.type,
                body.amount,
                body.description,
                body.date
            );
            return ContentService.createTextOutput(JSON.stringify(editRes)).setMimeType(
                ContentService.MimeType.JSON
            );
        }

        if (action === 'delete') {
            var delRes = deleteTransaction(body.id);
            return ContentService.createTextOutput(JSON.stringify(delRes)).setMimeType(
                ContentService.MimeType.JSON
            );
        }

        if (action === 'sync_wallets') {
            var walRes = syncWalletsSheet(body.wallets || []);
            return ContentService.createTextOutput(JSON.stringify(walRes)).setMimeType(
                ContentService.MimeType.JSON
            );
        }

        return ContentService.createTextOutput(
            JSON.stringify({ success: false, error: 'Unknown action' })
        ).setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
        return ContentService.createTextOutput(
            JSON.stringify({ success: false, error: err.toString() })
        ).setMimeType(ContentService.MimeType.JSON);
    }
}

// JALANKAN FUNGSI INI SEKALI untuk set spreadsheet yang sudah ada
function setSpreadsheetId() {
  var ssId = '1LZDKCQ5U1BcHbyoEiMUlR0XLPRTt8BfFVG4lSQz93eU'; // ID spreadsheet lama Anda
  PropertiesService.getUserProperties().setProperty('SPREADSHEET_ID', ssId);
  Logger.log('Spreadsheet ID berhasil di-set ke: ' + ssId);
}

function include(filename) {
    return HtmlService.createHtmlOutputFromFile(filename)
        .getContent();
}

function getOrCreateSpreadsheet() {
    var props = PropertiesService.getUserProperties();
    var ssId = props.getProperty('SPREADSHEET_ID') || '1LZDKCQ5U1BcHbyoEiMUlR0XLPRTt8BfFVG4lSQz93eU';
    var ss;

    if (ssId) {
        try {
            ss = SpreadsheetApp.openById(ssId);
        } catch (e) {
            ssId = null;
        }
    }

    if (!ssId) {
        ss = SpreadsheetApp.create('CatatUang_DB');
        var sheet = ss.getActiveSheet();
        sheet.setName('Transactions');
        sheet.appendRow(['ID', 'Date', 'Type', 'Amount', 'Description', 'Timestamp']);
        ssId = ss.getId();
        props.setProperty('SPREADSHEET_ID', ssId);
    }

    return ss;
}

function addTransactionWithId(customId, type, amount, description, dateStr) {
    try {
        var ss = getOrCreateSpreadsheet();
        var sheet = ss.getSheetByName('Transactions');
        if (!sheet) {
            sheet = ss.insertSheet('Transactions');
            sheet.appendRow(['ID', 'Date', 'Type', 'Amount', 'Description', 'Timestamp']);
        }

        var id = customId || Utilities.getUuid();
        var timestamp = new Date();
        var dateObj = new Date(dateStr);
        var amountNum = Number(amount);

        sheet.appendRow([id, dateObj, type, amountNum, description, timestamp]);
        return { success: true, id: id };
    } catch (e) {
        return { success: false, error: e.toString() };
    }
}

function addTransaction(type, amount, description, dateStr) {
    return addTransactionWithId(null, type, amount, description, dateStr);
}

function getAllTransactionsForApi() {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName('Transactions');
    if (!sheet) return [];
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return [];

    var data = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
    var result = [];
    for (var i = 0; i < data.length; i++) {
        var row = data[i];
        if (!row[0]) continue;
        var isoDate = '';
        if (row[1] instanceof Date && !isNaN(row[1].getTime())) {
            isoDate = Utilities.formatDate(row[1], Session.getScriptTimeZone(), 'yyyy-MM-dd');
        } else {
            var d = new Date(row[1]);
            isoDate = !isNaN(d.getTime())
                ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd')
                : String(row[1] || '').slice(0, 10);
        }
        var ts = row[5] instanceof Date && !isNaN(row[5].getTime())
            ? row[5].toISOString()
            : new Date().toISOString();

        result.push({
            id: String(row[0]),
            date: isoDate,
            type: String(row[2] || ''),
            amount: Math.round(Number(row[3]) || 0),
            description: String(row[4] || ''),
            timestamp: ts
        });
    }
    return result;
}

function getAllWalletsForApi() {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName('Dompet');
    if (!sheet) return [];
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return [];

    var data = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
    var result = [];
    for (var i = 0; i < data.length; i++) {
        var row = data[i];
        if (!row[0] || !row[1]) continue;
        result.push({
            id: String(row[0]),
            name: String(row[1]),
            type: String(row[2] || 'other'),
            initialBalance: Math.round(Number(row[3]) || 0),
            color: String(row[4] || '#FAFAFA'),
            icon: String(row[5] || 'Wallet'),
            note: String(row[6] || ''),
            createdAt: row[7] instanceof Date ? row[7].toISOString() : String(row[7] || new Date().toISOString())
        });
    }
    return result;
}

function syncWalletsSheet(wallets) {
    try {
        var ss = getOrCreateSpreadsheet();
        var sheet = ss.getSheetByName('Dompet');
        var headers = ['id', 'name', 'type', 'initialBalance', 'color', 'icon', 'note', 'createdAt'];
        if (!sheet) {
            sheet = ss.insertSheet('Dompet');
        }
        sheet.clearContents();
        var matrix = [headers];
        for (var i = 0; i < wallets.length; i++) {
            var w = wallets[i];
            matrix.push([
                w.id || '',
                w.name || '',
                w.type || 'other',
                Math.round(Number(w.initialBalance) || 0),
                w.color || '#FAFAFA',
                w.icon || 'Wallet',
                w.note || '',
                w.createdAt || new Date().toISOString()
            ]);
        }
        sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
        sheet.setFrozenRows(1);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#09090B').setFontColor('#FAFAFA');
        return { success: true };
    } catch (e) {
        return { success: false, error: e.toString() };
    }
}

function getTransactions(filterType) {
    try {
        var ss = getOrCreateSpreadsheet();
        var sheet = ss.getSheetByName('Transactions');
        if (!sheet) return [];
        var lastRow = sheet.getLastRow();
        if (lastRow <= 1) return [];

        var data = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
        var now = new Date();
        var filteredData = data.filter(function (row) {
            if (!row[0]) return false;
            var rowDate = new Date(row[1]);
            if (filterType === 'daily') return isSameDay(now, rowDate);
            if (filterType === 'weekly') return isSameWeek(now, rowDate);
            if (filterType === 'monthly') return isSameMonth(now, rowDate);
            return true;
        });

        filteredData.sort(function (a, b) {
            return new Date(b[1]) - new Date(a[1]);
        });

        return filteredData.map(function (row) {
            return {
                id: row[0],
                date: formatDate(row[1]),
                type: row[2],
                amount: row[3],
                description: row[4]
            };
        });
    } catch (e) {
        Logger.log('Error in getTransactions: ' + e.toString());
        return [];
    }
}

function getSummary() {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName('Transactions');
    var data = sheet.getDataRange().getValues();
    data.shift();

    var totalIncome = 0;
    var totalExpense = 0;

    data.forEach(function (row) {
        var type = row[2];
        var amount = Number(row[3]);
        if (type === 'Masuk') totalIncome += amount;
        else if (type === 'Keluar') totalExpense += amount;
    });

    return {
        income: totalIncome,
        expense: totalExpense,
        balance: totalIncome - totalExpense
    };
}

function getMonthlyStats() {
    try {
        var ss = getOrCreateSpreadsheet();
        var sheet = ss.getSheetByName('Transactions');
        if (!sheet) return createEmptyMonthlyStats();
        var lastRow = sheet.getLastRow();
        if (lastRow <= 1) return createEmptyMonthlyStats();

        var data = sheet.getRange(2, 1, lastRow - 1, 6).getValues().filter(function(row) {
            return row[0] && row[1];
        });

        var now = new Date();
        var currentMonth = now.getMonth();
        var currentYear = now.getFullYear();
        var monthsStats = [];

        for (var i = 5; i >= 0; i--) {
            var targetDate = new Date(currentYear, currentMonth - i, 1);
            var monthData = {
                month: targetDate.getMonth(),
                year: targetDate.getFullYear(),
                monthName: getMonthName(targetDate),
                income: 0,
                expense: 0
            };

            data.forEach(function(row) {
                var rowDate = new Date(row[1]);
                if (rowDate.getMonth() === monthData.month && rowDate.getFullYear() === monthData.year) {
                    var type = row[2];
                    var amount = Number(row[3]);
                    if (type === 'Masuk') monthData.income += amount;
                    else if (type === 'Keluar') monthData.expense += amount;
                }
            });
            monthsStats.push(monthData);
        }

        return {
            currentMonth: monthsStats[monthsStats.length - 1],
            previousMonth: monthsStats.length > 1 ? monthsStats[monthsStats.length - 2] : null,
            last6Months: monthsStats
        };
    } catch (e) {
        return createEmptyMonthlyStats();
    }
}

function createEmptyMonthlyStats() {
    var now = new Date();
    var monthsStats = [];
    for (var i = 5; i >= 0; i--) {
        var targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        monthsStats.push({
            month: targetDate.getMonth(),
            year: targetDate.getFullYear(),
            monthName: getMonthName(targetDate),
            income: 0,
            expense: 0
        });
    }
    return {
        currentMonth: monthsStats[monthsStats.length - 1],
        previousMonth: monthsStats.length > 1 ? monthsStats[monthsStats.length - 2] : null,
        last6Months: monthsStats
    };
}

function getMonthName(date) {
    var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var monthName = months[date.getMonth()];
    var year = date.getFullYear();
    var now = new Date();
    return year !== now.getFullYear() ? monthName + ' ' + year : monthName;
}

function deleteTransaction(id) {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName('Transactions');
    var data = sheet.getDataRange().getValues();

    for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(id)) {
            sheet.deleteRow(i + 1);
            return { success: true };
        }
    }
    return { success: false, error: 'Not found' };
}

function editTransaction(id, type, amount, description, dateStr) {
    try {
        var ss = getOrCreateSpreadsheet();
        var sheet = ss.getSheetByName('Transactions');
        var data = sheet.getDataRange().getValues();

        for (var i = 1; i < data.length; i++) {
            if (String(data[i][0]) === String(id)) {
                var dateObj = new Date(dateStr);
                var amountNum = Number(amount);
                var range = sheet.getRange(i + 1, 2, 1, 4);
                range.setValues([[dateObj, type, amountNum, description]]);
                return { success: true };
            }
        }
        return { success: false, error: 'Not found' };
    } catch (e) {
        return { success: false, error: e.toString() };
    }
}

function isSameDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
}

function isSameWeek(d1, d2) {
    var onejan = new Date(d1.getFullYear(), 0, 1);
    var week1 = Math.ceil((((d1.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
    var week2 = Math.ceil((((d2.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
    return d1.getFullYear() === d2.getFullYear() && week1 === week2;
}

function isSameMonth(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth();
}

function formatDate(date) {
    var d = new Date(date);
    var day = ('0' + d.getDate()).slice(-2);
    var month = ('0' + (d.getMonth() + 1)).slice(-2);
    var year = d.getFullYear();
    return day + '/' + month + '/' + year;
}
