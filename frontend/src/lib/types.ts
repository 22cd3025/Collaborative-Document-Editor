export type Permission = "owner" | "editor" | "commenter" | "viewer";

export type User = {
  id: string;
  name: string;
  email: string;
  profile_photo?: string | null;
  bio?: string | null;
  is_verified: boolean;
  last_active_at?: string | null;
};

export type Document = {
  id: string;
  title: string;
  content: Record<string, unknown>;
  is_public: boolean;
  share_token: string;
  workspace_id?: string | null;
  tags: string[];
  permission: Permission;
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: string;
  author_id: string;
  parent_id?: string | null;
  body: string;
  anchor: Record<string, unknown>;
  resolved: boolean;
  created_at: string;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  read_at?: string | null;
  created_at: string;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Version = {
  id: string;
  label: string;
  change_summary: string;
  created_at: string;
};

export type Activity = {
  id: string;
  action: string;
  detail: string;
  created_at: string;
};
