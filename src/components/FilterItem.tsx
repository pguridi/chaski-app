import React from "react";
import { useTranslation } from "react-i18next";
import { Input, Button } from "@heroui/react"; // Adjust based on your UI library
import { FilterInterface } from "../interfaces";
import { RiCloseLine } from "@remixicon/react";
import SelectField from "./SelectField";

interface FilterItemProps {
  index: number;
  filter: FilterInterface;
  onFilterChange: (index: number, updatedFilter: FilterInterface) => void;
  onRemove: (index: number) => void;
  isLast: boolean;
}

const FilterItem: React.FC<FilterItemProps> = ({
  index,
  filter,
  onFilterChange,
  onRemove,
  isLast,
}) => {
  const { t } = useTranslation('feeds');
  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange(index, { ...filter, value: e.target.value });
  };

  return (
    <div className="flex flex-col gap-1 justify-between mb-2">
      <div className="flex flex-row gap-2 items-center">
        <SelectField
          label={t('field')}
          className="max-w-xs"
          size="sm"
          variant="underlined"
          options={[
            { key: "LINK", label: t('linkField') },
            { key: "TITLE", label: t('titleField') },
            { key: "DESCRIPTION", label: t('descriptionField') },
          ]}
          value={filter.field}
          onValueChange={(field) => onFilterChange(index, { ...filter, field })}
        />

        <SelectField
          label={t('operator')}
          className="max-w-xs"
          size="sm"
          variant="underlined"
          options={[
            { key: "CONTAINS", label: t('contains') },
            { key: "NO_CONTAINS", label: t('noContains') },
            { key: "STARTS_WITH", label: t('startsWith') },
            { key: "ENDS_WITH", label: t('endsWith') },
          ]}
          value={filter.operator}
          onValueChange={(operator) => onFilterChange(index, { ...filter, operator })}
        />

        <Input
          type="text"
          label={t('value')}
          value={filter.value}
          onChange={handleValueChange}
          className="max-w-xs"
          size="sm"
          variant="underlined"
        />

        <Button
          onPress={() => onRemove(index)}
          color="danger"
          variant="light"
          isIconOnly
          size="sm"
        >
          <RiCloseLine></RiCloseLine>
        </Button>
      </div>

      {!isLast && (
        <div className="mx-auto">
          <SelectField
            label={t('connector')}
            className="w-24"
            size="sm"
            variant="underlined"
            options={[{ key: "AND", label: t('and') }, { key: "OR", label: t('or') }]}
            value={filter.logical_operator}
            onValueChange={(logical_operator) => onFilterChange(index, { ...filter, logical_operator })}
          />
        </div>
      )}
    </div>
  );
};

export default FilterItem;
