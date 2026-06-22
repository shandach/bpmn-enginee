import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FilePlus2,
  Maximize,
  Save,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AUTHORING_ROLES } from '@xmonitor/shared';
import { api } from '../../api/client';
import { useProcess, useSaveProcess } from '../../api/hooks';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { useToast } from '../../context/ToastContext';
import { ErrorState, Modal, Spinner } from '../../components/ui';
import { downloadText } from '../../lib/download';
import { BpmnEditor, type BpmnEditorHandle } from './BpmnEditor';
import { BLANK_BPMN } from './blank';

export function EditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useCurrentUser();
  const canAuthor = !!user && AUTHORING_ROLES.includes(user.role);

  const { data: def, isLoading } = useProcess(id);
  const save = useSaveProcess();
  const editorRef = useRef<BpmnEditorHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('New Process');
  const [saving, setSaving] = useState(false);
  const [genOpen, setGenOpen] = useState(false);
  const [genPrompt, setGenPrompt] = useState('');
  const [genBusy, setGenBusy] = useState(false);

  useEffect(() => {
    if (def) setName(def.name);
  }, [def]);

  if (!canAuthor) {
    return <ErrorState message="You need the Manager or Administrator role to edit processes." />;
  }

  const initialXml = isNew ? BLANK_BPMN : def?.bpmnXml;

  const onSave = async () => {
    if (!editorRef.current) return;
    setSaving(true);
    try {
      const xml = await editorRef.current.getXml();
      if (isNew) {
        const created = await api.processes.create({ name: name.trim() || 'New Process', bpmnXml: xml });
        toast.push('Process created', 'success');
        navigate(`/workflow/processes/${created.id}/edit`, { replace: true });
      } else {
        await save.mutateAsync({ id: id!, input: { name: name.trim(), bpmnXml: xml } });
        toast.push('Process saved', 'success');
      }
    } catch (e) {
      toast.push((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const onExport = async () => {
    if (!editorRef.current) return;
    const xml = await editorRef.current.getXml();
    downloadText(`${(name || 'process').replace(/\s+/g, '-').toLowerCase()}.bpmn`, xml);
  };

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editorRef.current) return;
    try {
      await editorRef.current.importXml(await file.text());
      toast.push('Diagram imported', 'success');
    } catch {
      toast.push('Could not import — invalid BPMN file', 'error');
    }
    e.target.value = '';
  };

  const onNew = async () => {
    await editorRef.current?.importXml(BLANK_BPMN);
    setName('New Process');
  };

  const onGenerate = async () => {
    if (!genPrompt.trim() || !editorRef.current) return;
    setGenBusy(true);
    try {
      const { bpmnXml } = await api.processes.generate(genPrompt.trim());
      await editorRef.current.importXml(bpmnXml);
      toast.push('Draft generated — review and refine', 'success');
      setGenOpen(false);
      setGenPrompt('');
    } catch (e) {
      toast.push((e as Error).message, 'error');
    } finally {
      setGenBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/workflow/processes" className="btn-ghost btn-sm">
            <ArrowLeft className="h-4 w-4" /> Processes
          </Link>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input max-w-xs font-medium"
            placeholder="Process name"
          />
          {!isNew && def && (
            <span className="text-xs text-slate-400">v{def.version}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-violet-700"
            onClick={() => setGenOpen(true)}
            title="Generate a draft from a description"
          >
            <Sparkles className="h-4 w-4" /> Generate
          </button>
          <button className="btn-secondary btn-sm" onClick={onNew} title="New blank diagram">
            <FilePlus2 className="h-4 w-4" /> New
          </button>
          <button className="btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import
          </button>
          <button className="btn-secondary btn-sm" onClick={onExport}>
            <Download className="h-4 w-4" /> Export
          </button>
          <div className="mx-1 h-5 w-px bg-slate-200" />
          <button className="btn-ghost btn-sm" onClick={() => editorRef.current?.zoomOut()} title="Zoom out">
            <ZoomOut className="h-4 w-4" />
          </button>
          <button className="btn-ghost btn-sm" onClick={() => editorRef.current?.zoomFit()} title="Fit">
            <Maximize className="h-4 w-4" />
          </button>
          <button className="btn-ghost btn-sm" onClick={() => editorRef.current?.zoomIn()} title="Zoom in">
            <ZoomIn className="h-4 w-4" />
          </button>
          <div className="mx-1 h-5 w-px bg-slate-200" />
          <button className="btn-primary btn-sm" onClick={onSave} disabled={saving}>
            <Save className="h-4 w-4" /> {isNew ? 'Create' : 'Save'}
          </button>
        </div>
      </div>

      <p className="mb-3 text-xs text-slate-500">
        Tip: select a <span className="font-medium">User Task</span> and set its role under
        <span className="font-medium"> Candidate Groups</span> (e.g. <code>risk-manager</code>). On
        gateways, set each flow's condition to <code>{"${decision == 'approved'}"}</code> or name it
        “Approved” / “Rejected”.
      </p>

      {isLoading && !isNew ? (
        <Spinner label="Loading diagram…" />
      ) : initialXml ? (
        <div className="h-[72vh] min-h-[460px]">
          <BpmnEditor key={isNew ? 'new' : id} ref={editorRef} xml={initialXml} />
        </div>
      ) : (
        <Spinner />
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".bpmn,.xml"
        className="hidden"
        onChange={onImportFile}
      />

      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate from description"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setGenOpen(false)}>
              Cancel
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
              onClick={onGenerate}
              disabled={genBusy || !genPrompt.trim()}
            >
              <Sparkles className="h-4 w-4" /> {genBusy ? 'Generating…' : 'Generate'}
            </button>
          </>
        }
      >
        <p className="mb-2 text-sm text-slate-600">
          Describe the process in plain language. A draft diagram is generated for you to refine.
        </p>
        <textarea
          className="input min-h-[140px] resize-y font-mono text-xs"
          value={genPrompt}
          onChange={(e) => setGenPrompt(e.target.value)}
          placeholder={
            'Create a credit approval process.\nDocument verification.\nScoring.\nIf score > 700 approve, otherwise reject.'
          }
        />
        <p className="mt-2 text-xs text-slate-400">
          Placeholder for the future AI Assistant — today this uses a deterministic generator.
        </p>
      </Modal>
    </div>
  );
}
