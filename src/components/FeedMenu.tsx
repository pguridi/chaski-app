import { useState } from "react";
import { Button } from "@heroui/react";
import { RiDownload2Line, RiMore2Line, RiUpload2Line, RiExpandUpDownLine, RiContractUpDownLine } from "@remixicon/react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../AppContext";
import { exportOPML, importOPML } from "../helpers/feedsData";
import { useMenuCommand } from "../helpers/menuCommands";
import { separator } from "../helpers/nativeMenu";
import MenuPopover from "./MenuPopover";

interface FeedMenuProps {
  iconSize?: number;
  handleFoldAll?: () => void;
  handleUnfoldAll?: () => void;
}

export default function FeedMenu({ iconSize = 18, handleFoldAll, handleUnfoldAll }: FeedMenuProps) {
  const { t } = useTranslation("sidebar");
  const { t: tMenu } = useTranslation("menu");
  const { currentAccount } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleImport = async () => {
    if (!currentAccount?.id) return;
    setIsImporting(true);
    try {
      const file = await open({
        multiple: false,
        directory: false,
        filters: [{ name: "OPML", extensions: ["opml", "xml"] }],
      });
      if (file) {
        setIsOpen(false);
        await importOPML(currentAccount.id, file);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsImporting(false);
    }
  };

  const handleExport = async () => {
    if (!currentAccount?.id) return;
    setIsExporting(true);
    try {
      const file = await save({
        defaultPath: `${currentAccount.name}.opml`,
        filters: [{ name: "OPML", extensions: ["opml"] }],
      });
      if (file) {
        setIsOpen(false);
        await exportOPML(currentAccount.id, file);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsExporting(false);
    }
  };

  const canImport = currentAccount?.kind === "local";
  useMenuCommand("importOpml", canImport && !isImporting ? handleImport : null);
  useMenuCommand("exportOpml", currentAccount?.id && !isExporting ? handleExport : null);

  if (!currentAccount?.id) return null;

  return (
    <MenuPopover
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      tooltip={t("feedMenu")}
      menuItems={() => [
        { text: tMenu("collapseFolders"), action: () => handleFoldAll?.() },
        { text: tMenu("expandFolders"), action: () => handleUnfoldAll?.() },
        separator,
        ...(canImport ? [{ text: tMenu("importOpml"), enabled: !isImporting, action: () => void handleImport() }] : []),
        { text: tMenu("exportOpml"), enabled: !isExporting, action: () => void handleExport() },
      ]}
      trigger={
        <Button isIconOnly variant="light" aria-label={t("feedMenu")} className="text-foreground-500">
          <RiMore2Line size={iconSize} />
        </Button>
      }
    >
      <div className="flex flex-col gap-1 p-1 w-44">
        <Button
          variant="light"
          className="justify-start"
          startContent={<RiContractUpDownLine size={16} />}
          onPress={() => { handleFoldAll?.(); setIsOpen(false); }}
        >
          {t("foldAll")}
        </Button>
        <Button
          variant="light"
          className="justify-start"
          startContent={<RiExpandUpDownLine size={16} />}
          onPress={() => { handleUnfoldAll?.(); setIsOpen(false); }}
        >
          {t("unfoldAll")}
        </Button>
        {canImport && (
          <Button
            variant="light"
            className="justify-start"
            startContent={<RiDownload2Line size={16} />}
            isLoading={isImporting}
            onPress={handleImport}
          >
            {t("importOpml")}
          </Button>
        )}
        <Button
          variant="light"
          className="justify-start"
          startContent={<RiUpload2Line size={16} />}
          isLoading={isExporting}
          onPress={handleExport}
        >
          {t("exportOpml")}
        </Button>
      </div>
    </MenuPopover>
  );
}
