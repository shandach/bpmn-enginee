import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import BpmnModeler from 'bpmn-js/lib/Modeler';
import {
  BpmnPropertiesPanelModule,
  BpmnPropertiesProviderModule,
  CamundaPlatformPropertiesProviderModule,
} from 'bpmn-js-properties-panel';
import camundaModdleDescriptor from 'camunda-bpmn-moddle/resources/camunda.json';

import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-js.css';
import 'bpmn-js/dist/assets/bpmn-font/css/bpmn.css';
import '@bpmn-io/properties-panel/dist/assets/properties-panel.css';

export interface BpmnEditorHandle {
  getXml: () => Promise<string>;
  importXml: (xml: string) => Promise<void>;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomFit: () => void;
}

/**
 * Thin React wrapper around a bpmn-js Modeler with the properties panel and the
 * Camunda moddle extension (so users can set a UserTask's role via
 * "Candidate Groups" and flow conditions). The modeler is created once; XML is
 * applied imperatively to avoid tearing it down on every render.
 */
export const BpmnEditor = forwardRef<BpmnEditorHandle, { xml: string }>(
  function BpmnEditor({ xml }, ref) {
    const canvasRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const modelerRef = useRef<BpmnModeler | null>(null);

    useEffect(() => {
      if (!canvasRef.current || !panelRef.current) return;
      const modeler = new BpmnModeler({
        container: canvasRef.current,
        propertiesPanel: { parent: panelRef.current },
        additionalModules: [
          BpmnPropertiesPanelModule,
          BpmnPropertiesProviderModule,
          CamundaPlatformPropertiesProviderModule,
        ],
        moddleExtensions: { camunda: camundaModdleDescriptor as never },
      });
      modelerRef.current = modeler;

      modeler
        .importXML(xml)
        .then(() => fit(modeler))
        .catch((err: unknown) => console.error('[bpmn] import failed', err));

      return () => {
        modeler.destroy();
        modelerRef.current = null;
      };
      // Create exactly once; subsequent XML is loaded via the imperative handle.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useImperativeHandle(ref, () => ({
      getXml: async () => {
        const { xml: out } = await modelerRef.current!.saveXML({ format: true });
        return out ?? '';
      },
      importXml: async (x: string) => {
        await modelerRef.current!.importXML(x);
        fit(modelerRef.current!);
      },
      zoomIn: () => {
        const c = modelerRef.current!.get('canvas') as Canvas;
        c.zoom(c.zoom() + 0.2);
      },
      zoomOut: () => {
        const c = modelerRef.current!.get('canvas') as Canvas;
        c.zoom(Math.max(0.2, c.zoom() - 0.2));
      },
      zoomFit: () => fit(modelerRef.current!),
    }));

    return (
      <div className="flex h-full overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
        <div ref={canvasRef} className="h-full min-w-0 flex-1 bg-[#fbfcfe]" />
        <div ref={panelRef} className="h-full w-80 shrink-0 overflow-auto border-l border-slate-200 bg-white" />
      </div>
    );
  },
);

interface Canvas {
  zoom: (level?: number | string, center?: string) => number;
}

function fit(modeler: BpmnModeler): void {
  try {
    (modeler.get('canvas') as Canvas).zoom('fit-viewport', 'auto');
  } catch {
    /* canvas not ready */
  }
}
