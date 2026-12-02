import {
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  FileVideo,
} from "lucide-react";

type Kind = "text" | "image" | "video" | "audio" | "pdf" | "sheet" | "archive" | "other";

/** Tipo do arquivo em categorias de ícone. Sem tipo (null) é um documento de texto do app. */
export function fileKind(type: string | null): Kind {
  if (!type || type.startsWith("text/")) return "text";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type === "application/pdf") return "pdf";
  if (/sheet|excel|csv/.test(type)) return "sheet";
  if (/zip|compressed|tar|rar|7z/.test(type)) return "archive";
  return "other";
}

export function FileTypeIcon({ type, className }: { type: string | null; className?: string }) {
  const props = { "aria-hidden": true, className } as const;
  switch (fileKind(type)) {
    case "text":
      return <FileText {...props} />;
    case "image":
      return <FileImage {...props} />;
    case "video":
      return <FileVideo {...props} />;
    case "audio":
      return <FileAudio {...props} />;
    case "pdf":
      return <FileType2 {...props} />;
    case "sheet":
      return <FileSpreadsheet {...props} />;
    case "archive":
      return <FileArchive {...props} />;
    default:
      return <File {...props} />;
  }
}
