"use client";

import { IconButton, Panel } from "@aideui/core";
import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear, CloudUploadLinear, TrashBinMinimalisticLinear } from "@aideui/core/icons";
import { Button, Checkbox, FileCard, FileInput, FileTypeIcon, Toolbar, ToolbarPillTabs, ToolbarSearchInput } from "@aideui/core";
import { ProtaskDeleteDialog } from "../../_shared/protask-actions";
import { Modal } from "../../_shared/modal";
import { MicellaneousPageHeader, MicellaneousTemplateShell } from "../_chrome";

type FileTile = {
  id: string;
  name: string;
  meta: string;
  kind: "folder" | "doc" | "fig" | "ai" | "gif" | "ppt" | "zip" | "rar" | "png";
};

const folderTiles: FileTile[] = [
  { id: "uiux", name: "UI/UX Reference", meta: "8 Files", kind: "folder" },
  { id: "internal", name: "Internal Project", meta: "8 Files", kind: "folder" },
  { id: "brand", name: "How to Build Brand", meta: "8 Files", kind: "folder" },
  { id: "systems", name: "Design Systems", meta: "8 Files", kind: "folder" },
  { id: "flutter", name: "Flutter 101", meta: "8 Files", kind: "folder" },
];

const fileTiles: FileTile[] = [
  { id: "mom", name: "3rd Meeting MOM", meta: "100 KB", kind: "doc" },
  { id: "requirement", name: "New Requirement", meta: "100 KB", kind: "fig" },
  { id: "banner", name: "Banner", meta: "100 KB", kind: "ai" },
  { id: "cta", name: "CTA Promo", meta: "100 KB", kind: "gif" },
  { id: "presentation", name: "Project Presentation", meta: "100 KB", kind: "ppt" },
  { id: "photo", name: "Photo Material", meta: "100 KB", kind: "zip" },
  { id: "brainstorm", name: "Brainstorming", meta: "100 KB", kind: "doc" },
  { id: "marketing", name: "Marketing Material", meta: "100 KB", kind: "rar" },
  { id: "pitching", name: "Pitching Template", meta: "100 KB", kind: "ppt" },
  { id: "logo", name: "New Logo", meta: "100 KB", kind: "png" },
];

const extensionKinds: Record<string, FileTile["kind"]> = {
  fig: "fig", ai: "ai", gif: "gif", ppt: "ppt", pptx: "ppt", zip: "zip", rar: "rar", png: "png",
};

type Scope = "all" | "folders" | "files";

const scopeOptions: { label: string; value: Scope }[] = [
  { label: "All", value: "all" },
  { label: "Folders", value: "folders" },
  { label: "Files", value: "files" },
];

type PickedFile = { id: string; name: string; size: number; kind: FileTile["kind"] };

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function MicellaneousFilesPage() {
  return (
    <Suspense fallback={null}>
      <MicellaneousFilesContent />
    </Suspense>
  );
}

function MicellaneousFilesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pickerRef = useRef<HTMLInputElement>(null);
  const nextIdRef = useRef(0);
  const [folders, setFolders] = useState(folderTiles);
  const [fileList, setFileList] = useState(fileTiles);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const dialog = searchParams.get("dialog");
  const isUploadDialog = dialog === "add-files" || dialog === "add-files-uploading";
  const compactView = searchParams.get("view") === "file-manager-1";
  const deleteTarget = deleteTargetId ? [...folders, ...fileList].find((tile) => tile.id === deleteTargetId) : undefined;
  const normalizedQuery = query.trim().toLowerCase();
  const matches = (tile: FileTile) => tile.name.toLowerCase().includes(normalizedQuery);
  const visibleFolders = (compactView ? folders.slice(0, 4) : folders).filter(matches);
  const visibleFiles = (compactView ? fileList.slice(0, 8) : fileList).filter(matches);

  const closeUpload = () => {
    setUploadOpen(false);
    setPicked([]);
    if (dialog) router.replace("/templates/micellaneous-template/files");
  };
  const closeDelete = () => {
    setDeleteTargetId(null);
    if (dialog) router.replace("/templates/micellaneous-template/files");
  };
  const confirmDelete = () => {
    if (!deleteTarget) return;
    setFolders((current) => current.filter((tile) => tile.id !== deleteTarget.id));
    setFileList((current) => current.filter((tile) => tile.id !== deleteTarget.id));
    setSelectedIds([]);
    setQuery("");
    closeDelete();
  };
  const handlePick = (list: FileList | null) => {
    const chosen = Array.from(list ?? []).map((file) => ({
      id: `local-${nextIdRef.current++}`,
      name: file.name,
      size: file.size,
      kind: extensionKinds[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? "doc",
    }));
    setPicked((current) => [...current, ...chosen]);
    if (pickerRef.current) pickerRef.current.value = "";
  };
  const confirmUpload = () => {
    if (picked.length === 0) return;
    setFileList((current) => [
      ...picked.map((file) => ({ id: file.id, name: file.name, meta: formatSize(file.size), kind: file.kind })),
      ...current,
    ]);
    setQuery("");
    if (scope === "folders") setScope("files");
    setSelectedIds([]);
    closeUpload();
  };
  const toggleSelected = (id: string, checked: boolean) =>
    setSelectedIds((current) => (checked ? [...current, id] : current.filter((value) => value !== id)));

  return (
    <MicellaneousTemplateShell>
      <div className="flex flex-col gap-5">
        <MicellaneousPageHeader
          variant="collection"
          title="File Manager"
          current={compactView ? "File Manager-1" : "File Manager"}
          primaryAction={{ label: "Add File", icon: <AddCircleLinear size={18} />, onClick: () => { setPicked([]); setUploadOpen(true); } }}
        />
        <Toolbar
          className="gap-4 sm:max-lg:flex-col sm:max-lg:items-stretch lg:items-center"
          left={<ToolbarSearchInput placeholder="Search..." value={query} onChange={(next) => { setQuery(next); setSelectedIds([]); }} ariaLabel="Search files" />}
          right={
            <ToolbarPillTabs
              tabs={scopeOptions.map((option) => ({ label: option.label, active: option.value === scope }))}
              onChange={(index) => { setScope(scopeOptions[index].value); setSelectedIds([]); }}
            />
          }
        />
        <p className="text-xs font-medium text-fg-grey-500">
          Selected {selectedIds.length} of {folders.length + fileList.length}.
        </p>
        {scope !== "files" && (
          <TileSection title="Folders" tiles={visibleFolders} total={folders.length} selectedIds={selectedIds} onSelect={toggleSelected} onDelete={setDeleteTargetId} />
        )}
        {scope !== "folders" && (
          <TileSection title="Files" tiles={visibleFiles} total={fileList.length} selectedIds={selectedIds} onSelect={toggleSelected} onDelete={setDeleteTargetId} />
        )}
        <ProtaskDeleteDialog
          open={!!deleteTarget}
          title={deleteTarget?.kind === "folder" ? "Delete Folder?" : "Delete File?"}
          description={deleteTarget ? `Do you want to delete "${deleteTarget.name}"? This action can't be undone` : "Nothing selected."}
          onClose={closeDelete}
          onConfirm={confirmDelete}
        />
        <Modal open={uploadOpen || isUploadDialog} onClose={closeUpload} title="Add Files" width="w-[620px]">
          <div className="flex flex-col gap-5 p-6">
            <FileInput ref={pickerRef} aria-label="Choose files" multiple hidden onChange={(event) => handlePick(event.target.files)} />
            <Panel variant="custom" className="rounded-2xl border border-dashed border-fg-blue-300 bg-fg-blue-100 p-5 text-center">
              <CloudUploadLinear size={32} color="var(--fg-blue)" />
              <p className="mt-3 text-sm font-medium leading-5 tracking-fg text-fg-black">Choose files from your device</p>
              <p className="mt-1 text-xs font-medium leading-4 tracking-fg text-fg-grey-700">
                Local demo: only file names and sizes are kept on this page. Nothing is uploaded.
              </p>
              <Button className="mt-3" color="grey" variant="secondary" onClick={() => pickerRef.current?.click()}>Browse Files</Button>
            </Panel>
            <div className="flex flex-col gap-3">
              {picked.length === 0 ? (
                <p className="text-center text-sm text-fg-grey-500">No files chosen yet.</p>
              ) : (
                picked.map((file) => (
                  <FileCard
                    key={file.id}
                    file={{ id: file.id, name: file.name, size: formatSize(file.size), state: "uploaded" }}
                    onRemove={(id) => setPicked((current) => current.filter((item) => item.id !== id))}
                  />
                ))
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-fg-grey-200 p-6">
            <Button color="grey" variant="tertiary" onClick={closeUpload}>Cancel</Button>
            <Button disabled={picked.length === 0} onClick={confirmUpload}>Add to List</Button>
          </div>
        </Modal>
      </div>
    </MicellaneousTemplateShell>
  );
}

function TileSection({
  title, tiles, total, selectedIds, onSelect, onDelete,
}: {
  title: string;
  tiles: FileTile[];
  total: number;
  selectedIds: string[];
  onSelect: (id: string, checked: boolean) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="text-xl font-semibold text-fg-black">
        {title} <span className="text-sm font-medium text-fg-grey-500">({tiles.length === total ? total : `${tiles.length} of ${total}`})</span>
      </h2>
      {tiles.length === 0 ? (
        <p className="mt-5 text-sm text-fg-grey-500">{total === 0 ? `No ${title.toLowerCase()}.` : `No ${title.toLowerCase()} match your search.`}</p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-5">
          {tiles.map((tile) => (
            <FileManagerTile key={tile.id} tile={tile} selected={selectedIds.includes(tile.id)} onSelect={(checked) => onSelect(tile.id, checked)} onDelete={() => onDelete(tile.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

function FileManagerTile({ tile, selected, onSelect, onDelete }: { tile: FileTile; selected: boolean; onSelect: (checked: boolean) => void; onDelete: () => void }) {
  const iconFileName = tile.kind === "folder" ? "folder" : tile.id.startsWith("local-") ? tile.name : `${tile.name}.${tile.kind}`;

  return (
    <Panel variant="custom" className="rounded-[20px] border border-fg-grey-200 bg-background p-4">
      <div className="flex items-start justify-between">
        <Checkbox checked={selected} onChange={onSelect} aria-label={`Select ${tile.name}`} />
        <IconButton aria-label={`Delete ${tile.name}`} type="button" color="grey" variant="ghost" size="sm" onClick={onDelete}><TrashBinMinimalisticLinear size={16} /></IconButton>
      </div>
      <div className="mt-8 flex h-28 items-center justify-center">
        <FileTypeIcon fileName={iconFileName} className="!size-24" />
      </div>
      <p className="mt-8 truncate text-center text-base font-semibold text-fg-black">{tile.name}</p>
      <p className="mt-2 text-center text-sm font-medium text-fg-grey-500">{tile.meta}</p>
    </Panel>
  );
}
