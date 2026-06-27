import { BarChart2 } from 'lucide-react';

type Props = {
  onBack?: () => void;
  title?: string;
};

export default function Header({ onBack, title }: Props) {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
      <div className="flex items-center gap-2 text-blue-600">
        <BarChart2 size={24} />
        <span className="font-bold text-lg text-gray-900">見積もりツール</span>
      </div>
      {onBack && (
        <>
          <span className="text-gray-400">/</span>
          <button onClick={onBack} className="text-blue-600 hover:underline text-sm">
            一覧に戻る
          </button>
        </>
      )}
      {title && (
        <>
          <span className="text-gray-400">/</span>
          <span className="text-gray-700 text-sm font-medium">{title}</span>
        </>
      )}
    </header>
  );
}
