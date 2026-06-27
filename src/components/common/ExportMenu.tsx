import { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown } from 'lucide-react';
import type { Project, WorkloadProject, FPProject } from '../../types';
import { exportProjectJson } from '../../utils/exportJson';
import { exportWorkloadExcel, exportWorkloadCsv, exportFPExcel, exportFPCsv } from '../../utils/exportExcel';

type Props = { project: Project };

export default function ExportMenu({ project }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const items =
    project.type === 'workload'
      ? [
          { label: 'Excelダウンロード (.xlsx)', action: () => exportWorkloadExcel(project as WorkloadProject) },
          { label: 'CSVダウンロード (.csv)', action: () => exportWorkloadCsv(project as WorkloadProject) },
          { label: 'JSONエクスポート', action: () => exportProjectJson(project) },
        ]
      : [
          { label: 'Excelダウンロード (.xlsx)', action: () => exportFPExcel(project as FPProject) },
          { label: 'CSVダウンロード (.csv)', action: () => exportFPCsv(project as FPProject) },
          { label: 'JSONエクスポート', action: () => exportProjectJson(project) },
        ];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-700"
      >
        <Download size={14} />
        エクスポート
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-52 bg-white border border-gray-200 rounded-xl shadow-lg z-30 overflow-hidden">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => { item.action(); setOpen(false); }}
              className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
