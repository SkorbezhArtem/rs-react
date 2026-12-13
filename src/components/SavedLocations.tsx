import type { SavedLocation } from '../hooks/useSavedLocations';
import { describeWeatherCode, formatUpdatedAt } from '../utils/weatherPresentation';
import { RefreshIcon, RemoveIcon } from './ActionIcons';
import styles from './SavedLocations.module.css';
import backdropStyles from './weatherBackdrop.module.css';
import { formatTemperature } from './WeatherSections';

interface SavedLocationRowProps {
  item: SavedLocation;
  onRemove: (id: string) => void;
  onRefetch: (id: string) => void;
}

function SavedLocationWeatherMeta({
  item,
  isLoading,
}: {
  item: SavedLocation;
  isLoading: boolean;
}) {
  if (!item.weather) {
    return (
      <span className={styles.weatherLine}>
        <span>({item.units})</span>
        {isLoading && (
          <span className={styles.statusLoading} aria-live="polite">
            Refreshing...
          </span>
        )}
      </span>
    );
  }
  const { icon, label } = describeWeatherCode(item.weather.code);
  const temp = formatTemperature(item.weather.tempC, item.units);
  const updated = formatUpdatedAt(item.weather.fetchedAt);

  return (
    <span className={styles.weatherLine}>
      <span>
        {icon} {temp} ({item.units}, code: {item.weather.code})
      </span>
      <span className={styles.conditionChip}>{label}</span>
      {isLoading ? (
        <span className={styles.statusLoading} aria-live="polite">
          Refreshing...
        </span>
      ) : (
        <span className={styles.updatedChip}>Updated: {updated}</span>
      )}
    </span>
  );
}

function SavedLocationRow({ item, onRemove, onRefetch }: SavedLocationRowProps) {
  const isLoading = item.status === 'loading';
  const errorMessage = item.status === 'error' ? item.error : undefined;
  const theme = item.weather ? describeWeatherCode(item.weather.code).theme : null;
  const rowClass = theme
    ? `${styles.savedItem} ${backdropStyles.backdrop} ${backdropStyles[theme]}`
    : styles.savedItem;

  return (
    <li className={rowClass}>
      <div className={styles.savedInfo}>
        <strong className={styles.cityLine}>{item.name}</strong>
        <SavedLocationWeatherMeta item={item} isLoading={isLoading} />
        {errorMessage && (
          <span className={styles.statusError} role="alert">
            {errorMessage}
          </span>
        )}
      </div>
      <div className={styles.rowActions}>
        <button
          className={styles.rowButton}
          type="button"
          aria-label={`Refresh ${item.name}`}
          disabled={isLoading}
          onClick={() => onRefetch(item.id)}
        >
          <RefreshIcon />
          <span className={styles.buttonLabel}>Refresh</span>
        </button>
        <button
          className={`${styles.rowButton} ${styles.removeButton}`}
          type="button"
          aria-label={`Remove ${item.name}`}
          onClick={() => onRemove(item.id)}
        >
          <RemoveIcon />
          <span className={styles.buttonLabel}>Remove</span>
        </button>
      </div>
    </li>
  );
}

export function SavedLocationsSection(props: {
  items: SavedLocation[];
  onRemove: (id: string) => void;
  onRefetch: (id: string) => void;
}) {
  if (props.items.length === 0) {
    return null;
  }
  return (
    <section className={styles.savedSection} aria-label="Saved locations">
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionHeading}>Saved locations</h2>
        <span className={styles.countBadge}>{props.items.length}</span>
      </div>
      <ul className={styles.savedList}>
        {props.items.map((item) => (
          <SavedLocationRow
            key={item.id}
            item={item}
            onRemove={props.onRemove}
            onRefetch={props.onRefetch}
          />
        ))}
      </ul>
    </section>
  );
}
