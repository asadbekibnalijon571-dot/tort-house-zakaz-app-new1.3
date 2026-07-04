/**
 * Tort House Zakaz - Google Apps Script proxy v1.2
 * Deploy: Apps Script > Deploy > New deployment > Web app
 * Execute as: Me
 * Who has access: Anyone
 */
const SHEET_ID = 'GOOGLE_SHEET_ID_BU_YERGA';
const SHEET_NAME = 'Zakazlar';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    if (data.type === 'reserve_id') return reserveId_(data);
    if (data.type === 'telegram') return sendTelegram_(data);
    if (data.type === 'sheet') return appendSheet_(data.order);
    return json_({ok:false, error:'Unknown type'});
  } catch (err) {
    return json_({ok:false, error:String(err)});
  }
}

function reserveId_(data) {
  const prefix = data.prefix || 'TH';
  const dateKey = data.dateKey || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'ddMMyyyy');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const key = 'counter_' + dateKey;
    const last = Number(props.getProperty(key) || '0') + 1;
    props.setProperty(key, String(last));
    const seq = ('0000' + last).slice(-4);
    return json_({ok:true, orderId: prefix + '-' + seq + dateKey, seq:last, dateKey:dateKey});
  } finally {
    lock.releaseLock();
  }
}

function sendTelegram_(data) {
  const text = data.text || '';
  const baseUrl = 'https://api.telegram.org/bot' + data.botToken + '/';

  // Avval zakaz matni alohida xabar bo‘lib ketadi.
  const msgRes = UrlFetchApp.fetch(baseUrl + 'sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({chat_id: data.chatId, text: text}),
    muteHttpExceptions:true
  });
  const msgBody = JSON.parse(msgRes.getContentText());

  // Rasm bo‘lsa, sifat pasaymasligi uchun sendPhoto emas, sendDocument ishlatiladi.
  if (data.image && String(data.image).indexOf('base64,') > -1) {
    const filename = (data.orderId || 'zakaz') + '_rasm.jpg';
    const blob = dataUrlToBlob_(data.image, filename);
    const docRes = UrlFetchApp.fetch(baseUrl + 'sendDocument', {
      method:'post',
      payload:{
        chat_id: data.chatId,
        caption: '📎 Zakaz rasmi: ' + (data.orderId || ''),
        document: blob
      },
      muteHttpExceptions:true
    });
    const docBody = JSON.parse(docRes.getContentText());
    return json_({
      ok: !!msgBody.ok && !!docBody.ok,
      message_id: msgBody.result && msgBody.result.message_id,
      document_message_id: docBody.result && docBody.result.message_id,
      error: msgBody.description || docBody.description || ''
    });
  }

  return json_({ok: msgBody.ok, message_id: msgBody.result && msgBody.result.message_id, error: msgBody.description || ''});
}

function dataUrlToBlob_(dataUrl, filename) {
  const parts = dataUrl.split(',');
  const contentType = (parts[0].match(/data:(.*?);base64/) || [])[1] || 'image/jpeg';
  const bytes = Utilities.base64Decode(parts[1]);
  return Utilities.newBlob(bytes, contentType, filename);
}

function appendSheet_(o) {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  sh.appendRow([
    o.orderId, o.acceptedAt, o.customerName, o.customerPhone, o.source,
    o.sourceOther, o.cakeType, o.filling, o.cakeColor, o.cakeText,
    o.comment, o.price, o.prepayment, o.remaining, o.pickup,
    o.operatorName, o.branchName, o.status, o.telegramSent, o.printed,
    o.image ? 'Rasm bor' : 'Rasm yo‘q'
  ]);
  return json_({ok:true});
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
