/**
 * ユーザーにメッセージを表示します。
 * UIが利用できないコンテキスト（エディタからの実行など）でもエラーにならないようにします。
 */
function showAlert(message: string): void {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.alert(message);
  } catch (e) {
    Logger.log(`[ALERT]: ${message}`);
  }
}

/**
 * Spreadsheetのメニューにカスタムメニューを追加します。
 */
function onOpen(): void {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('🚀 メール送信ツール')
      .addItem('スプレッドシートの初期設定', 'setupSheet')
      .addSeparator()
      .addItem('メール送信実行', 'sendEmails')
      .addToUi();
  } catch (e) {
    Logger.log('Menu could not be created (Active context required)');
  }
}

/**
 * 使用するスプレッドシートを取得します。
 * スタンドアロンの場合はIDを指定する必要があります。
 */
function getTargetSpreadsheet(): GoogleAppsScript.Spreadsheet.Spreadsheet {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;

  // 【重要】GitHub公開時はIDを直接書かないようにします。
  // スクリプトプロパティから取得するか、空文字にしておき、利用時に設定するようにします。
  const props = PropertiesService.getScriptProperties();
  const spreadsheetId = props.getProperty('SPREADSHEET_ID') || '';
  
  if (!spreadsheetId) {
    throw new Error('スプレッドシートIDが設定されていません。スクリプトプロパティ「SPREADSHEET_ID」を設定してください。');
  }

  return SpreadsheetApp.openById(spreadsheetId);
}

/**
 * 必要なヘッダーを設定します。
 */
function setupSheet(): void {
  try {
    const ss = getTargetSpreadsheet();
    const sheet = ss.getActiveSheet();
    const headers = ['宛名', 'メールアドレス', '件名', '本文', 'ステータス'];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    showAlert('初期設定が完了しました。');
  } catch (e) {
    Logger.log(`Error in setupSheet: ${e.message}`);
  }
}

/**
 * シートのデータに基づいてメールを送信します。
 */
function sendEmails(): void {
  const ss = getTargetSpreadsheet();
  const sheet = ss.getActiveSheet();
  const data = sheet.getDataRange().getValues();
  
  if (data.length <= 1) {
    showAlert('送信するデータがありません。');
    return;
  }

  const header = data[0];
  const rows = data.slice(1);
  
  // 列のインデックスを取得
  const nameIdx = header.indexOf('宛名');
  const emailIdx = header.indexOf('メールアドレス');
  const subjectIdx = header.indexOf('件名');
  const bodyIdx = header.indexOf('本文');
  const statusIdx = header.indexOf('ステータス');

  let sentCount = 0;

  rows.forEach((row, index) => {
    const name = row[nameIdx];
    const email = row[emailIdx];
    let subject = row[subjectIdx];
    let body = row[bodyIdx];
    const status = row[statusIdx];

    // すでに送信済み、またはメールアドレスがない場合はスキップ
    if (status === '送信完了' || !email) {
      return;
    }

    try {
      // テンプレート置換 ( {{宛名}} を実際のの名前に置換 )
      subject = subject.replace(/{{宛名}}/g, name);
      body = body.replace(/{{宛名}}/g, name);

      // メール送信
      GmailApp.sendEmail(email, subject, body);

      // ステータス更新
      sheet.getRange(index + 2, statusIdx + 1).setValue('送信完了');
      sentCount++;
    } catch (e) {
      Logger.log(`Error sending to ${email}: ${e}`);
      sheet.getRange(index + 2, statusIdx + 1).setValue(`エラー: ${e.message}`);
    }
  });

  showAlert(`${sentCount} 件のメール送信が完了しました。`);
}
