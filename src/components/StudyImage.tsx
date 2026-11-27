import React, { useEffect, useState } from 'react';
import { ExternalLink, ImageOff, RefreshCw } from 'lucide-react';

export function normalizeImageUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';

  // Block dangerous schemes
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) {
    return '';
  }

  // Convert common Google Drive sharing links to direct view URLs
  const driveFileMatch = trimmed.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/
  );
  if (driveFileMatch) {
    return `https://drive.google.com/uc?export=view&id=${driveFileMatch[1]}`;
  }

  const driveOpenMatch = trimmed.match(
    /^https?:\/\/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/
  );
  if (driveOpenMatch) {
    return `https://drive.google.com/uc?export=view&id=${driveOpenMatch[1]}`;
  }

  return trimmed;
}

interface StudyImageProps {
  url: string;
  caption?: string;
  altFallback?: string;
  compact?: boolean;
}

export const StudyImage: React.FC<StudyImageProps> = ({
  url,
  caption,
  altFallback = 'Imagem ilustrativa do tópico de estudo',
  compact = false,
}) => {
  const normalizedUrl = normalizeImageUrl(url);
  // attempt 0: no-referrer (avoids hotlink blocks); attempt 1: default browser referrer; attempt 2: failed
  const [attempt, setAttempt] = useState<0 | 1 | 2>(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setLoaded(false);
  }, [normalizedUrl]);

  if (!normalizedUrl) {
    return null;
  }

  const handleImageError = () => {
    setLoaded(false);
    if (attempt === 0) {
      setAttempt(1);
    } else {
      setAttempt(2);
    }
  };

  const handleRetry = () => {
    setLoaded(false);
    setAttempt(0);
  };

  if (attempt === 2) {
    return (
      <div
        className={`rounded-lg border border-[#262B36] bg-[#0B0D12] flex flex-col items-center justify-center text-center gap-2.5 ${
          compact ? 'p-4 min-h-[120px]' : 'p-6 min-h-[200px]'
        }`}
      >
        <ImageOff className="w-6 h-6 text-amber-400" />
        <div className="space-y-1 max-w-md">
          <p className="text-xs font-medium text-slate-200">
            Não foi possível exibir esta imagem diretamente no navegador.
          </p>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            O servidor de origem pode bloquear incorporação externa, exigir abertura direta ou o link pode estar bloqueado por extensão/rede.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <a
            href={normalizedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A202B] hover:bg-[#242C3A] border border-[#2D3546] text-xs font-medium text-orange-300 transition-colors"
          >
            <span>Abrir imagem em nova aba</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151922] hover:bg-[#1E2430] border border-[#262B36] text-xs text-slate-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar novamente</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-[#090B10] overflow-hidden">
      {!loaded && (
        <div
          className={`w-full flex items-center justify-center text-xs text-slate-500 animate-pulse ${
            compact ? 'h-32' : 'h-56'
          }`}
        >
          Carregando imagem...
        </div>
      )}
      <img
        key={`${normalizedUrl}-${attempt}`}
        src={normalizedUrl}
        alt={caption || altFallback}
        referrerPolicy={attempt === 0 ? 'no-referrer' : 'strict-origin-when-cross-origin'}
        onLoad={() => setLoaded(true)}
        onError={handleImageError}
        className={`w-full object-contain transition-opacity duration-200 ${
          compact ? 'max-h-40' : 'max-h-[420px]'
        } ${loaded ? 'opacity-100 block' : 'opacity-0 absolute inset-0 pointer-events-none'}`}
      />
      {loaded && !compact && (
        <a
          href={normalizedUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Abrir imagem em tamanho original"
          className="absolute top-2.5 right-2.5 p-1.5 rounded-md bg-black/65 hover:bg-black/85 border border-white/15 text-slate-200 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
};
