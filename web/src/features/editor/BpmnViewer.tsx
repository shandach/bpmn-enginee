import { useEffect, useRef } from 'react';
import NavigatedViewer from 'bpmn-js/lib/NavigatedViewer';

import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-js.css';
import 'bpmn-js/dist/assets/bpmn-font/css/bpmn.css';

/**
 * Read-only diagram view (pan/zoom, no editing). `highlight` marks the BPMN
 * element ids a running instance currently sits on.
 */
export function BpmnViewer({
  xml,
  highlight = [],
  className,
}: {
  xml: string;
  highlight?: string[];
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const highlightKey = highlight.join(',');

  useEffect(() => {
    if (!containerRef.current) return;
    const viewer = new NavigatedViewer({ container: containerRef.current });
    let cancelled = false;

    viewer
      .importXML(xml)
      .then(() => {
        if (cancelled) return;
        const canvas = viewer.get('canvas') as {
          zoom: (l: string, c: string) => void;
          addMarker: (id: string, cls: string) => void;
        };
        canvas.zoom('fit-viewport', 'auto');
        for (const id of highlight) {
          try {
            canvas.addMarker(id, 'wf-current');
          } catch {
            /* element not in this diagram */
          }
        }
      })
      .catch((err: unknown) => console.error('[bpmn] viewer import failed', err));

    return () => {
      cancelled = true;
      viewer.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xml, highlightKey]);

  return <div ref={containerRef} className={className} />;
}
