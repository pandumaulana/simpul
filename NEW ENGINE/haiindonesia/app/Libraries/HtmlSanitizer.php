<?php

namespace App\Libraries;

/**
 * Lightweight HTML sanitizer for rich article content.
 * Removes script tags, event handlers, and dangerous attributes
 * while preserving all formatting tags produced by Tiptap.
 */
class HtmlSanitizer
{
    private const ALLOWED_TAGS = [
        'p', 'br', 'hr',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'small', 'sub', 'sup',
        'ul', 'ol', 'li',
        'blockquote', 'pre', 'code',
        'a', 'img',
        'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
        'figure', 'figcaption',
        'div', 'span',
    ];

    private const DANGEROUS_ATTRS = [
        'onabort', 'onblur', 'onchange', 'onclick', 'ondblclick', 'onerror',
        'onfocus', 'onkeydown', 'onkeypress', 'onkeyup', 'onload', 'onmousedown',
        'onmousemove', 'onmouseout', 'onmouseover', 'onmouseup', 'onreset',
        'onresize', 'onscroll', 'onselect', 'onsubmit', 'onunload',
        'formaction', 'srcdoc',
    ];

    public static function clean(?string $html): ?string
    {
        if ($html === null || $html === '') return $html;

        // Strip disallowed tags
        $html = strip_tags($html, '<' . implode('><', self::ALLOWED_TAGS) . '>');

        // Use DOMDocument to clean attributes
        $dom = new \DOMDocument('1.0', 'UTF-8');
        libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="UTF-8"><body>' . $html . '</body>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();

        $xpath = new \DOMXPath($dom);

        // Remove all on* event attributes and dangerous attributes
        foreach (self::DANGEROUS_ATTRS as $attr) {
            foreach ($xpath->query('//@' . $attr) as $node) {
                $node->ownerElement->removeAttribute($attr);
            }
        }

        // Remove javascript: and data: hrefs/srcs
        foreach ($xpath->query('//@href | //@src | //@action') as $attr) {
            $val = strtolower(trim($attr->value));
            if (str_starts_with($val, 'javascript:') || str_starts_with($val, 'data:text/html')) {
                $attr->ownerElement->removeAttribute($attr->name);
            }
        }

        // Extract inner body content
        $body = $dom->getElementsByTagName('body')->item(0);
        if (! $body) return $html;

        $result = '';
        foreach ($body->childNodes as $child) {
            $result .= $dom->saveHTML($child);
        }

        return $result;
    }
}
