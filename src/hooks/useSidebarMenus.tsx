import { MouseEvent, ReactNode, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import FeedSiteEditModal from "../components/FeedSiteEditModal";
import FeedSiteFiltersModal from "../components/FeedSiteFiltersModal";
import FolderActions from "../components/FolderActions";
import { getFeed, updateEntriesAsReadByFeedId, updateEntriesAsReadByFolder } from "../helpers/feedsData";
import { NativeMenuItem, openContextMenu, separator } from "../helpers/nativeMenu";
import { isMacOS } from "../helpers/platform";
import { useEntries } from "../IndexEntriesContext";
import { AccountInterface, FeedInterface } from "../interfaces";
import { useDeleteFeed } from "./useDeleteFeed";

export interface SidebarMenus {
  openFeedMenu?: (event: MouseEvent, feed: FeedInterface) => void;
  openFolderMenu?: (event: MouseEvent, folder: string) => void;
}

/** Context menus of the sidebar, and the forms they open. The web view keeps its own menu outside macOS. */
export function useSidebarMenus(account: AccountInterface): SidebarMenus & { forms: ReactNode } {
  const { t } = useTranslation("menu");
  const navigate = useNavigate();
  const { folderName } = useParams({ strict: false }) as { folderName?: string };
  const { dropCache } = useEntries();
  const deleteFeed = useDeleteFeed();
  const [feedForm, setFeedForm] = useState<{ feed: FeedInterface; kind: "edit" | "filters" } | null>(null);
  const [folderForm, setFolderForm] = useState<{ folder: string; kind: "rename" | "delete" } | null>(null);

  if (!isMacOS) return { forms: null };

  const openFeedForm = async (feed: FeedInterface, kind: "edit" | "filters") => {
    try {
      // The sidebar only has part of the feed.
      setFeedForm({ feed: await getFeed(feed.id!), kind });
    } catch (error) {
      console.error(error);
    }
  };

  const markAsRead = (update: () => Promise<void>): NativeMenuItem => ({
    text: t("markAllAsRead"),
    action: () => void update().then(dropCache),
  });

  const openFeedMenu = (event: MouseEvent, feed: FeedInterface) =>
    openContextMenu(event, [
      markAsRead(() => updateEntriesAsReadByFeedId(feed.id!)),
      separator,
      { text: t("editFeed"), action: () => void openFeedForm(feed, "edit") },
      ...(account.kind === "greaderapi"
        ? []
        : [{ text: t("feedFilters"), action: () => void openFeedForm(feed, "filters") }]),
      separator,
      { text: t("deleteFeed"), action: () => void deleteFeed(feed) },
    ]);

  const openFolderMenu = (event: MouseEvent, folder: string) =>
    openContextMenu(event, [
      markAsRead(() => updateEntriesAsReadByFolder(folder, account.id!)),
      separator,
      { text: t("renameFolder"), action: () => setFolderForm({ folder, kind: "rename" }) },
      { text: t("deleteFolder"), action: () => setFolderForm({ folder, kind: "delete" }) },
    ]);

  const showsFolder = folderForm !== null && folderName === `${account.id}-${folderForm.folder}`;

  const forms = (
    <>
      {feedForm && (
        <>
          <FeedSiteEditModal
            key={`edit-${feedForm.feed.id}`}
            feed={feedForm.feed}
            setFeed={() => {}}
            isOpen={feedForm.kind === "edit"}
            onOpenChange={() => setFeedForm(null)}
          />
          <FeedSiteFiltersModal
            key={`filters-${feedForm.feed.id}`}
            feed={feedForm.feed}
            isOpen={feedForm.kind === "filters"}
            onOpenChange={() => setFeedForm(null)}
          />
        </>
      )}
      {folderForm && (
        <FolderActions
          accountId={account.id!}
          folder={folderForm.folder}
          renameOpen={folderForm.kind === "rename"}
          onRenameOpenChange={() => setFolderForm(null)}
          deleteOpen={folderForm.kind === "delete"}
          onDeleteOpenChange={() => setFolderForm(null)}
          onRenamed={(newName) => {
            if (showsFolder) navigate({ to: "/folders/$folderName", params: { folderName: `${account.id}-${newName}` } });
          }}
          onDeleted={() => (showsFolder ? navigate({ to: "/" }) : dropCache())}
        />
      )}
    </>
  );

  return { openFeedMenu, openFolderMenu, forms };
}
