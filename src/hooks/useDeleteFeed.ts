import { useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { confirmDelete } from "../helpers/dialogs";
import { destroyFeed } from "../helpers/feedsData";
import { isMacOS } from "../helpers/platform";
import { useEntries } from "../IndexEntriesContext";
import { FeedInterface } from "../interfaces";
import { useNotification } from "../NotificationContext";

export function useDeleteFeed() {
  const { t } = useTranslation(["feeds", "menu"]);
  const navigate = useNavigate();
  const { feedId } = useParams({ strict: false }) as { feedId?: string };
  const { addNotification } = useNotification();
  const { dropCache } = useEntries();

  return async (feed: FeedInterface) => {
    if (
      isMacOS &&
      !(await confirmDelete(t("menu:confirm.deleteFeed", { name: feed.title }), t("menu:confirm.deleteFeedInfo")))
    ) {
      return;
    }

    try {
      const response = await destroyFeed(feed);
      if (response.success) {
        addNotification(t("feeds:feedDeleted"), response.message, "success");
        if (feedId === feed.id?.toString()) navigate({ to: "/" });
        else dropCache();
      } else {
        addNotification(t("feeds:failedToDelete"), response.message, "danger");
      }
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : t("feeds:failedToDelete");
      addNotification(t("feeds:error"), errorMessage, "danger");
    }
  };
}
