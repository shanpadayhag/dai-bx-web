import Skeleton from '@/core/components/atoms/skeleton';
import LoadingStatus from '@/core/components/molecules/loading-status';
import CardPropertyField from '@/features/board/components/card-property-field';
import type BoardProperty from '@/features/board/entities/board-property';
import type CardPropertyValue from '@/features/board/entities/card-property-value';

type ItemPropertiesProps = {
  properties: readonly BoardProperty[] | null;
  values: readonly CardPropertyValue[];
  onEnterValue: (propertyId: string, enteredValue: string) => boolean;
};

const ItemProperties = ({ properties, values, onEnterValue }: ItemPropertiesProps) => {
  if (properties === null) {
    return (
      <LoadingStatus label="Loading properties">
        <Skeleton className="h-9 w-full rounded-[10px]" />
      </LoadingStatus>
    );
  }
  if (properties.length === 0) return null;
  const valuesByPropertyId = new Map(values.map((value) => [value.propertyId, value]));
  return (
    <section aria-label="Properties" className="grid grid-cols-[minmax(0,1fr)] gap-3 @md:gap-2">
      {properties.map((property) => (
        <CardPropertyField
          key={property.id}
          property={property}
          value={valuesByPropertyId.get(property.id)}
          onEnterValue={onEnterValue}
        />
      ))}
    </section>
  );
};

export default ItemProperties;
