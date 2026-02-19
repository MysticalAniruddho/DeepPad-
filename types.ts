
export enum NoteType {
  STANDARD = 'STANDARD',
  PRIVATE = 'PRIVATE'
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  folderId: string | null;
  type: NoteType;
  tags: string[];
  isChecklist?: boolean;
  images?: string[];
}

export interface Folder {
  id: string;
  name: string;
  type: NoteType;
}

export interface AppState {
  notes: Note[];
  folders: Folder[];
  activeNoteId: string | null;
  activeFolderId: string | null;
  isVaultLocked: boolean;
  searchQuery: string;
}
