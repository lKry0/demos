<?php
// Lead form handler: receives one application from the site form (js/main.js, sendLead)
// and sends it to the company by email and, if config.php has a bot token, to Telegram.
// A copy of every lead is saved in /leads as a backup (mail() can land in spam).
// Backup files are named <date>_<random>.php: open them via FTP, skip the first line.

header('Content-Type: application/json; charset=utf-8');

// PHP warnings must not break the JSON response
ini_set('display_errors', '0');

// Where leads go. The company's real address before launch.
$to = 'info@wizefundinggroup.com';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false]);
    exit;
}

// Honeypot: bots fill hidden fields, real people don't.
// Answer "ok" so the bot does not try again.
if (!empty($_POST['website'])) {
    echo json_encode(['ok' => true]);
    exit;
}

// Three steps take a person more than 3 seconds. Faster (or no time at all) = a bot.
if ((int) ($_POST['elapsed'] ?? 0) < 3000) {
    echo json_encode(['ok' => true]);
    exit;
}

$name = field('name', 100);
$phone = field('phone', 40);
$email = field('email', 120);

if ($name === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}

// Consent to calls and texts is required (the checkbox in step 3)
if (($_POST['consent'] ?? '') !== 'yes') {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}

$ip = preg_replace('/[^0-9a-f.:]/i', '', $_SERVER['REMOTE_ADDR'] ?? '');
$time = gmdate('Y-m-d H:i:s') . ' UTC';
$goal = field('goal_label', 60);

$text = "New application from the website\n\n"
      . "Name: $name\n"
      . "Phone: $phone\n"
      . "Email: $email\n"
      . line('Best time to call', field('time', 20))
      . "\n"
      . line('Goal', $goal)
      . line('City', field('city', 100))
      . line(field('amount1_label', 40), field('amount1', 40))
      . line(field('amount2_label', 40), field('amount2', 40))
      . line('Credit score', field('score', 20))
      . "\n"
      . line('Form', field('source', 100))
      . line('Page', field('page_url', 300));

// Ad click data (UTM, gclid, fbclid) saved by main.js on the first visit
$source = line('utm_source', field('utm_source', 150))
        . line('utm_medium', field('utm_medium', 150))
        . line('utm_campaign', field('utm_campaign', 150))
        . line('utm_term', field('utm_term', 150))
        . line('utm_content', field('utm_content', 150))
        . line('gclid', field('gclid', 150))
        . line('fbclid', field('fbclid', 150))
        . line('First page', field('landing_page', 300))
        . line('Came from site', field('referrer', 300));
if ($source !== '') {
    $text .= "\nWhere the lead came from\n" . $source;
}

$text .= "\nConsent to calls and texts (TCPA): yes, $time, IP $ip\n"
       . 'Text shown: "' . field('consent_text', 600) . "\"\n";

// Backup copy on the server (.php with exit, so it can't be opened in a browser)
$dir = __DIR__ . '/leads';
if (!is_dir($dir)) {
    mkdir($dir, 0755);
    // Nobody opens this folder from a browser (the files are .php with exit anyway)
    file_put_contents($dir . '/.htaccess', "Require all denied\n");
}
$file = $dir . '/' . date('Y-m-d_H-i-s') . '_' . bin2hex(random_bytes(3)) . '.php';
$saved = file_put_contents($file, "<?php exit; ?>\n" . $text) !== false;

// Email. Reply-To = the client, so the office can answer straight from the inbox.
$host = preg_replace('/[^a-z0-9.:-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
$mailHost = preg_replace('/^www\./', '', preg_replace('/:\d+$/', '', $host));
$subjectText = 'New lead: ' . $name . ($goal !== '' ? ' · ' . $goal : '');
$subject = '=?UTF-8?B?' . base64_encode($subjectText) . '?=';
$headers = "From: Wize website <noreply@$mailHost>\r\n"
         . "Reply-To: $email\r\n"
         . "MIME-Version: 1.0\r\n"
         . "Content-Type: text/plain; charset=UTF-8\r\n"
         . "Content-Transfer-Encoding: 8bit";

$mailed = mail($to, $subject, $text, $headers);

// Telegram (mail() from shared hosting often doesn't reach Gmail)
$telegram = sendTelegram($subjectText . "\n\n" . $text);

echo json_encode(['ok' => $telegram || $mailed || $saved]);

// One form field as a single line: no line breaks (they would allow header injection), max length
function field($name, $max)
{
    $value = (string) ($_POST[$name] ?? '');
    $value = trim(preg_replace('/[\r\n\t]+/', ' ', $value));
    return mb_substr($value, 0, $max);
}

// "Label: value" line, or nothing when the value is empty
function line($label, $value)
{
    return $value === '' ? '' : "$label: $value\n";
}

// Sends text to Telegram via the bot. Long text is split into 4000-char parts
// (Telegram limit is 4096 per message).
function sendTelegram($text)
{
    $config = __DIR__ . '/config.php';
    if (!is_file($config)) {
        return false;
    }
    require_once $config;
    if (TG_TOKEN === '' || TG_CHAT_ID === '') {
        return false;
    }

    $ok = true;
    foreach (mb_str_split($text, 4000) as $part) {
        $ch = curl_init('https://api.telegram.org/bot' . TG_TOKEN . '/sendMessage');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => ['chat_id' => TG_CHAT_ID, 'text' => $part],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
        ]);
        $response = json_decode((string) curl_exec($ch), true);
        curl_close($ch);
        if (empty($response['ok'])) {
            $ok = false;
        }
    }
    return $ok;
}
