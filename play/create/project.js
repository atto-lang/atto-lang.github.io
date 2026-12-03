// Local-only export. Never execute, flatten, or compile project sources via ABI v2.
const editors = [...document.querySelectorAll('textarea[data-path]')];
const exportButton = document.querySelector('#export-project');
const status = document.querySelector('#project-message');
const MAX_PROJECT_BYTES = 256 * 1024;
const expected = ['main.atto','report.atto','totals.atto','arithmetic.atto','pricing.atto','config.atto'];
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal:true,ignoreBOM:true});
if (editors.length === expected.length && editors.every((editor,i) => editor.dataset.path === expected[i])) {
  exportButton.disabled = false;
  exportButton.addEventListener('click', () => {
    let url;
    try {
      let total = 0;
      const files = editors.map(editor => {
        const source = editor.value;
        if (source.length > MAX_PROJECT_BYTES) throw new Error('Project exceeds export size limit.');
        const bytes = encoder.encode(source);
        total += bytes.length;
        if (total > MAX_PROJECT_BYTES) throw new Error('Project exceeds export size limit.');
        if (decoder.decode(bytes) !== source) throw new Error('Project contains invalid Unicode.');
        return {path:editor.dataset.path,source};
      });
      const json = JSON.stringify({format:'atto.project.v1',entry:'main.atto',files},null,2);
      if (encoder.encode(json).length > MAX_PROJECT_BYTES) throw new Error('Project JSON exceeds export size limit.');
      url = URL.createObjectURL(new Blob([json],{type:'application/json'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'storefront.atto-project.json';
      link.click();
      status.textContent = 'Project export requested. No source was sent to a server.';
    } catch (error) {
      status.textContent = 'Export failed: ' + error.message;
    } finally {
      if (url) setTimeout(() => URL.revokeObjectURL(url),60000);
    }
  });
}
