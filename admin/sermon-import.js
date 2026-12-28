(function (root) {
  'use strict';
  const fields = [
    ['SERMON TITLE','title',180],
    ['DATE PREACHED','date',10],
    ['SPEAKER','speaker',120],
    ['SERVICE TYPE','category',80],
    ['BIBLE PASSAGE','scripture',180],
    ['SHORT SUMMARY','summary',5000],
    ['FULL MESSAGE','body',100000]
  ];

  function clean(value) {
    return String(value || '').replace(/\\u00a0/g, ' ').replace(/\\r/g, '').trim();
  }

  function parseParagraphs(paragraphs) {
    const result = {};
    fields.forEach(([, key]) => { result[key] = ''; });
    let current = -1;
    let found = 0;

    for (const paragraph of paragraphs) {
      const raw = clean(paragraph);
      if (!raw) {
        if (current >= 0) result[fields[current][1]] += '\\n';
        continue;
      }

      const normalized = raw.replace(/[：﹕]$/, ':').trim();
      const headingIndex = fields.findIndex(([heading]) => {
        const escaped = heading.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&');
        return new RegExp('^' + escaped + '(?:\\\\s*:?\\\\s*|$)', 'i').test(normalized);
      });

      if (headingIndex >= 0) {
        if (headingIndex <= current) throw new Error('The Word document has repeated or out-of-order section headings. Use the BOL sermon template.');
        current = headingIndex;
        found++;
        const label = fields[current][0];
        const remainder = normalized.slice(label.length).replace(/^\\s*[:：﹕]?\\s*/, '');
        if (remainder && !/^\\[Replace:.*\\]$/i.test(remainder)) result[fields[current][1]] += remainder;
        continue;
      }

      if (current >= 0 && !/^\\[Replace:.*\\]$/i.test(raw) && raw !== 'BOL SERMON TEMPLATE') {
        result[fields[current][1]] += (result[fields[current][1]] ? '\\n' : '') + raw;
      }
    }

    if (found < fields.length) {
      const missing = fields.filter((_, index) => !paragraphs.some(p => new RegExp('^\\\\s*' + fields[index][0].replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '(?:\\\\s*:?|$)', 'i').test(clean(p))));
      throw new Error('I could not find these template sections: ' + missing.map(f => f[0]).join(', ') + '. Download a fresh BOL template and keep its headings unchanged.');
    }

    for (const [, key, max] of fields) {
      result[key] = result[key].trim();
      if (!['summary','body'].includes(key) && !result[key]) throw new Error('Complete ' + fields.find(f => f[1] === key)[0] + ' in the Word document.');
      if (result[key].length > max) throw new Error(fields.find(f => f[1] === key)[0] + ' is too long (maximum ' + max + ' characters).');
    }

    const date = result.date;
    const iso = date.match(/^\\d{4}-\\d{2}-\\d{2}$/) ? date :
      (date.match(/^\\d{1,2}[.\\/ -]\\d{1,2}[.\\/ -]\\d{4}$/) ?
        date.split(/[.\\/ -]/).map(v => v.padStart(2, '0')).reverse().join('-') : '');
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(iso) || !Number.isFinite(Date.parse(iso + 'T12:00:00Z')) || new Date(iso + 'T12:00:00Z').toISOString().slice(0,10) !== iso) {
      throw new Error('Enter the preaching date in Word as YYYY-MM-DD (for example 2026-12-27).');
    }
    result.date = iso;

    const category = ['Sunday Service','Hour of Power','Thanksgiving'].find(c => c.toLowerCase() === result.category.toLowerCase());
    if (!category) throw new Error('Service type must be Sunday Service, Hour of Power or Thanksgiving.');
    result.category = category;
    return result;
  }

  function readFileBuffer(file) {
    if (file && typeof file.arrayBuffer === 'function') return file.arrayBuffer();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Your browser could not read this file. Download it to your device and try again.'));
      reader.readAsArrayBuffer(file);
    });
  }

  async function readDocx(buffer, Zip, Parser) {
    if (!Zip || typeof Zip.loadAsync !== 'function') throw new Error('The Word reader did not load. Refresh the editor and try again.');
    if (!Parser) throw new Error('This browser cannot read Word documents. Update your browser and retry.');
    if (!buffer || buffer.byteLength > 10 * 1024 * 1024) throw new Error('Choose a Word document under 10 MB.');
    const zip = await Zip.loadAsync(buffer);
    const entry = zip.file('word/document.xml');
    if (!entry) throw new Error('This file is not a valid .docx document.');
    const xml = await entry.async('string');
    if (xml.length > 2 * 1024 * 1024 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('This Word document is too large or uses unsupported content.');
    const doc = new Parser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Word could not be read. Open it in Word and save a fresh .docx copy.');
    const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const paragraphs = Array.from(doc.getElementsByTagNameNS(ns, 'p')).map(p => {
      let value = '';
      function visit(node) {
        if (node.namespaceURI === ns && node.localName === 'del') return;
        if (node.namespaceURI === ns && node.localName === 't') { value += node.textContent; return; }
        if (node.namespaceURI === ns && ['br','cr'].includes(node.localName)) value += '\\n';
        if (node.namespaceURI === ns && node.localName === 'tab') value += ' ';
        for (let child = node.firstChild; child; child = child.nextSibling) visit(child);
      }
      visit(p);
      return value;
    });
    return parseParagraphs(paragraphs);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseParagraphs, readDocx };
    return;
  }

  root.BOLSermonImport = { parseParagraphs, readDocx };
  const input = document.getElementById('sermon-word');
  if (!input) return;
  input.addEventListener('change', async () => {
    const status = document.getElementById('import-status');
    const file = input.files && input.files[0];
    if (!file) return;
    status.textContent = 'Reading ' + file.name + '…';
    status.classList.remove('error');
    input.disabled = true;
    try {
      if (!/\\.docx$/i.test(file.name)) throw new Error('Choose the downloaded .docx template. Older .doc and PDF files cannot be imported.');
      if (file.size > 10 * 1024 * 1024) throw new Error('Choose a Word document under 10 MB.');
      const record = await readDocx(await readFileBuffer(file), root.JSZip, root.DOMParser);
      const keys = fields.map(([, key]) => key);
      const populated = keys.some(key => {
        const element = document.getElementById('sermon-' + key);
        return element && element.value.trim();
      });
      if (populated && !root.confirm('Replace the current sermon details with this Word document?')) {
        status.textContent = 'Import cancelled. Your current draft was not changed.';
        return;
      }
      keys.forEach(key => {
        const element = document.getElementById('sermon-' + key);
        if (element) element.value = record[key] || '';
      });
      const form = document.getElementById('sermon-form');
      form.dispatchEvent(new Event('input', { bubbles: true }));
      status.textContent = 'Import successful. All sermon fields have been filled from the Word document. Check the preview, then publish when ready.';
      status.classList.remove('error');
      document.getElementById('sermon-title').focus();
    } catch (error) {
      status.textContent = (error && error.message) || 'Import failed. Save the document as .docx and try again.';
      status.classList.add('error');
    } finally {
      input.disabled = false;
    }
  });
})(typeof window !== 'undefined' ? window : this);
