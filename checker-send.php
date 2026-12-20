<?php
// Gillani Group – work permit checker contact form. Sends the candidate's details by email to admin@gillanigroup.eu.
// Nothing is stored on the server. Only fields listed below are accepted.
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$to = 'admin@gillanigroup.eu';
$from = 'admin@gillanigroup.eu';
$policyVersion = 'Privacy Policy, version of 20 December 2026';

function out($ok, $code = 200) { http_response_code($code); echo json_encode(['ok' => $ok]); exit; }
function oneline($v, $max = 120) {
    $v = is_string($v) ? trim($v) : '';
    $v = str_replace(["\r", "\n", "\0"], ' ', $v);
    return mb_substr($v, 0, $max);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(false, 405);

// Spam trap: real visitors never fill this hidden field. Pretend success.
if (!empty($_POST['website'])) out(true);

$name    = oneline($_POST['name'] ?? '', 100);
$phone   = oneline($_POST['phone'] ?? '', 30);
$country = oneline($_POST['country'] ?? '', 60);
$result  = oneline($_POST['result'] ?? '', 80);
$job     = oneline($_POST['job'] ?? '', 60);
$c1 = !empty($_POST['consent_contact']);
$c3 = !empty($_POST['consent_whatsapp']);

if ($name === '' || !preg_match('/^\+\d[\d\s-]{7,17}$/', $phone) || !$c1) out(false, 400);

$stamp = gmdate('Y-m-d H:i:s') . ' UTC';
$lines = [
    'NEW CANDIDATE CONTACT REQUEST – Work permit eligibility checker (gillanigroup.eu)',
    '',
    'Name: ' . $name,
    'WhatsApp / phone: ' . $phone,
    'Country: ' . ($country !== '' ? $country : '-'),
    'Job selected: ' . ($job !== '' ? $job : '-'),
    'Checker result: ' . ($result !== '' ? $result : '-'),
    '',
    'CONSENT RECORD (keep this email as proof of consent)',
    'Sent at: ' . $stamp,
    'Consent to be contacted about work opportunities: YES',
    'Consent to receive vacancy news on WhatsApp: ' . ($c3 ? 'YES' : 'NO – do not send news'),
    'Policy shown: ' . $policyVersion,
    '',
    'Retention: delete this email and any copies 12 months after the last contact, or immediately if the candidate withdraws consent.',
];
$body = implode("\n", $lines);
$subject = 'Checker contact request: ' . $name;

$headers  = 'From: Gillani Group Website <' . $from . ">\r\n";
$headers .= "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";

$ok = mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f' . $from);
out((bool)$ok, $ok ? 200 : 500);
