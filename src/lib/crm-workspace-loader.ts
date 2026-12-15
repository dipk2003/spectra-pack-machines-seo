import type { CrmLead, CrmWorkspace } from './crm-types';

class WorkspaceChangedError extends Error {}

/** Publish only a complete workspace, so every filter and export sees all accessible leads. */
export async function loadCompleteCrmWorkspace(
  readPage: (offset: number) => Promise<CrmWorkspace>,
  onProgress?: (loaded: number, total: number) => void,
): Promise<CrmWorkspace> {
  // An insert, deletion or reassignment can shift offset pages. Retry a changed list once.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const first = await readPage(0);
      const leads = new Map<string, CrmLead>();
      let page = first;
      let offset = 0;
      for (;;) {
        if (page.viewer.userId !== first.viewer.userId ||
          page.viewer.canViewAllLeads !== first.viewer.canViewAllLeads ||
          page.viewer.role !== first.viewer.role) {
          throw new Error('CRM access changed. Reload the page before continuing.');
        }
        if (page.totalLeadCount !== first.totalLeadCount) throw new WorkspaceChangedError();
        for (const lead of page.leads) leads.set(lead.id, lead);
        onProgress?.(leads.size, first.totalLeadCount);
        if (!page.hasMoreLeads) break;
        if (!page.leads.length || page.nextOffset === null || page.nextOffset <= offset) {
          throw new Error('Could not load the complete lead list. Please try again.');
        }
        offset = page.nextOffset;
        page = await readPage(offset);
      }
      if (leads.size !== first.totalLeadCount) throw new WorkspaceChangedError();
      return { ...first, leads: Array.from(leads.values()), hasMoreLeads: false, nextOffset: null };
    } catch (error) {
      if (!(error instanceof WorkspaceChangedError)) throw error;
      if (attempt === 1) throw new Error('The lead list changed while loading. Please refresh the CRM.');
    }
  }
  throw new Error('Could not load the CRM.');
}

/** Read only a private change fingerprint before an automatic full-list refresh. */
export async function readCrmRevision(signal?:AbortSignal):Promise<string>{
  const r=await fetch('/api/crm/revision',{cache:'no-store',credentials:'same-origin',signal:signal||AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error(r.status===401?'Please sign in again.':'CRM change check failed. Retry refresh.');
  const d=await r.json();if(typeof d.userId!=='string'||!/^[a-f0-9]{64}$/.test(d.revision))throw new Error('Invalid CRM change check.');
  return d.userId+':'+d.revision;
}
export const needsWorkspaceRefresh=(next:string,previous:string,lastFullAt:number,now=Date.now())=>next!==previous||now-lastFullAt>=300_000;
