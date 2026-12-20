import { useTranslation } from "react-i18next";
import { useDisclosure } from "@heroui/react";
import { RiDeleteBinLine, RiEditLine, RiFilterLine } from "@remixicon/react";
import { FeedInterface } from "../interfaces";
import FeedSiteEditModal from "./FeedSiteEditModal";
import FeedSiteFiltersModal from "./FeedSiteFiltersModal";
import EntryListToolbar from "./EntryListToolbar";
import { useDeleteFeed } from "../hooks/useDeleteFeed";
import { useAppContext } from "../AppContext";

interface FeedPageActionsProps {
  feed: FeedInterface;
  setFeed: (feed: FeedInterface) => void;
  onMarkAsRead: () => void;
  onRefresh: () => void;
  refreshLoading?: boolean;
}

const FeedPageActions: React.FC<FeedPageActionsProps> = ({
  feed,
  setFeed,
  onMarkAsRead,
  onRefresh,
  refreshLoading,
}) => {
  const { t } = useTranslation(["entries", "menu"]);
  const deleteFeed = useDeleteFeed();
  const { currentAccount } = useAppContext();
  const filtersSupported = currentAccount?.kind !== "greaderapi";
  const editModal = useDisclosure();
  const filtersModal = useDisclosure();

  return (
    <>
      <EntryListToolbar
        onReload={onRefresh}
        reloadLoading={refreshLoading}
        onMarkAllAsRead={onMarkAsRead}
        extraActions={[
          { key: "edit", label: t("entries:editFeed"), menuLabel: t("menu:editFeed"), icon: <RiEditLine className="w-4 h-4" />, onPress: editModal.onOpen },
          ...(filtersSupported
            ? [{ key: "filters", label: t("entries:feedFilters"), menuLabel: t("menu:feedFilters"), icon: <RiFilterLine className="w-4 h-4" />, onPress: filtersModal.onOpen }]
            : []),
          { key: "delete", label: t("entries:removeFeed"), menuLabel: t("menu:deleteFeed"), icon: <RiDeleteBinLine className="w-4 h-4" />, color: "danger", onPress: () => deleteFeed(feed) },
        ]}
      />
      <FeedSiteEditModal
        key={"edit-modal-" + feed.id}
        feed={feed}
        setFeed={setFeed}
        isOpen={editModal.isOpen}
        onOpenChange={editModal.onOpenChange}
      />
      <FeedSiteFiltersModal
        key={"filters-" + feed.id}
        feed={feed}
        isOpen={filtersModal.isOpen}
        onOpenChange={filtersModal.onOpenChange}
      />
    </>
  );
};

export default FeedPageActions;
