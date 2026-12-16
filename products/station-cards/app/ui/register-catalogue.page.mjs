import { h, api, errorBox, mount } from './dom.mjs';
import { banner, breadcrumb, panel, scroll } from './common.mjs';

export const page = {
  id: 'admin-catalogue', route: '/admin/catalogue', title: 'Boards and roles', nav: null, perm: 'PERM-02',
  render(ctx) {
    let editBoardId = null, editRoleId = null, busy = false;
    const msgs = h('div', { testid: 'admin-messages' });
    const boardsBody = h('tbody'), rolesBody = h('tbody');
    const bCode = h('input', { id: 'board-code', testid: 'field-board-code' });
    const bName = h('input', { id: 'board-name', testid: 'field-board-name' });
    const rName = h('input', { id: 'role-name', testid: 'field-role-name' });
    const bSave = h('button', { type: 'submit', testid: 'save-board' }, 'Add board');
    const rSave = h('button', { type: 'submit', testid: 'save-role' }, 'Add role');
    const bSlot = h('span'), rSlot = h('span');
    const cancel = (testid, reset) => h('button', { type: 'button', testid, onclick: reset }, 'Cancel');
    const say = node => mount(msgs, node);
    const resetBoard = () => { editBoardId = null; bCode.value = bName.value = ''; bSave.textContent = 'Add board'; mount(bSlot); };
    const resetRole = () => { editRoleId = null; rName.value = ''; rSave.textContent = 'Add role'; mount(rSlot); };
    // One owner for busy state: a second action while one is running is ignored.
    const run = async action => {
      if (busy) return;
      busy = true; say(null);
      try { await action(); } catch (e) { say(errorBox(e)); } finally { busy = false; }
    };
    // Form values are kept on failure; they are cleared only after the server confirms.
    const act = (request, ok) => run(async () => {
      await request();
      resetBoard(); resetRole();
      await load();
      say(banner('ok', null, ok));
    });
    const boardRow = b => h('tr', { testid: `board-row-${b.id}` },
      h('td', null, b.code), h('td', null, b.name),
      h('td', null, h('span', { testid: `board-cards-${b.id}` }, String(b.cards))),
      h('td', null, b.retired ? 'Retired' : 'Active'),
      h('td', null,
        h('button', { type: 'button', testid: `edit-board-${b.id}`, onclick: () => {
          editBoardId = b.id; bCode.value = b.code; bName.value = b.name; bSave.textContent = 'Save board';
          mount(bSlot, cancel('cancel-board-edit', resetBoard));
        } }, 'Edit'),
        b.retired
          ? h('button', { type: 'button', testid: `restore-board-${b.id}`, onclick: () => act(() => api(`/api/admin/boards/${b.id}`, { method: 'PUT', body: { retired: false } }), 'Board restored.') }, 'Restore')
          : h('button', { type: 'button', testid: `retire-board-${b.id}`, onclick: () => act(() => api(`/api/admin/boards/${b.id}`, { method: 'DELETE' }), 'Board retired.') }, 'Retire')));
    const roleRow = r => h('tr', { testid: `role-row-${r.id}` },
      h('td', null, r.name),
      h('td', null, h('span', { testid: `role-stations-${r.id}` }, String(r.stations))),
      h('td', null,
        h('button', { type: 'button', testid: `edit-role-${r.id}`, onclick: () => {
          editRoleId = r.id; rName.value = r.name; rSave.textContent = 'Save role';
          mount(rSlot, cancel('cancel-role-edit', resetRole));
        } }, 'Edit'),
        h('button', { type: 'button', testid: `delete-role-${r.id}`, onclick: () => act(() => api(`/api/admin/roles/${r.id}`, { method: 'DELETE' }), 'Role deleted.') }, 'Delete')));
    const load = async () => {
      const [{ boards }, { roles }] = await Promise.all([api('/api/admin/boards'), api('/api/admin/roles')]);
      mount(boardsBody, boards.map(boardRow));
      mount(rolesBody, roles.map(roleRow));
    };
    const saveBoard = () => act(() => api(
      editBoardId ? `/api/admin/boards/${editBoardId}` : '/api/admin/boards',
      { method: editBoardId ? 'PUT' : 'POST', body: { code: bCode.value, name: bName.value } }),
      editBoardId ? 'Board saved.' : 'Board added.');
    const saveRole = () => act(() => api(
      editRoleId ? `/api/admin/roles/${editRoleId}` : '/api/admin/roles',
      { method: editRoleId ? 'PUT' : 'POST', body: { name: rName.value } }),
      editRoleId ? 'Role saved.' : 'Role added.');
    ctx.el.append(h('div', { testid: 'page-admin-catalogue' },
      breadcrumb([['Administration', '#/admin'], ['Boards and responsible roles']]),
      h('h1', null, 'Boards and responsible roles'),
      msgs,
      panel('Boards',
        h('form', { onsubmit: e => { e.preventDefault(); saveBoard(); } },
          h('label', { for: 'board-code' }, 'Code'), bCode,
          h('label', { for: 'board-name' }, 'Name'), bName, bSave, bSlot),
        scroll(h('table', { testid: 'boards-table' },
          h('thead', null, h('tr', null, h('th', null, 'Code'), h('th', null, 'Name'), h('th', null, 'Cards'), h('th', null, 'Status'), h('th', null))),
          boardsBody))),
      panel('Responsible roles',
        h('p', { testid: 'role-hint' }, "A role is a job title, like setup technician. Never a person's name."),
        h('form', { onsubmit: e => { e.preventDefault(); saveRole(); } },
          h('label', { for: 'role-name' }, 'Role'), rName, rSave, rSlot),
        scroll(h('table', { testid: 'roles-table' },
          h('thead', null, h('tr', null, h('th', null, 'Role'), h('th', null, 'Stations'), h('th', null))),
          rolesBody)))));
    run(load);
  }
};
