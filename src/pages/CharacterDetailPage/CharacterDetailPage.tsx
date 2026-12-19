import { useNavigate, useParams, useSearch } from '@tanstack/react-router';

import type { Character } from '../../api/rickAndMorty';
import { useCharacterDetail } from '../../hooks/useCharacterDetail';
import styles from './CharacterDetailPage.module.css';

function CharacterDetails({ character }: { character: Character }) {
  return (
    <>
      <div className={styles.portraitFrame}>
        <img
          className={styles.avatar}
          src={character.image}
          alt={character.name}
          width={240}
          height={240}
        />
      </div>

      <h2 className={styles.name}>{character.name}</h2>

      <dl className={styles.detailsList}>
        <dt>Status</dt>
        <dd>{character.status}</dd>

        <dt>Species</dt>
        <dd>{character.species}</dd>

        <dt>Gender</dt>
        <dd>{character.gender}</dd>

        <dt>Origin</dt>
        <dd>{character.origin.name}</dd>

        <dt>Location</dt>
        <dd>{character.location.name}</dd>

        <dt>Episodes</dt>
        <dd>{character.episode.length}</dd>
      </dl>
    </>
  );
}

export function CharacterDetailPage() {
  const { characterId } = useParams({ from: '/characters/$characterId' });
  const search = useSearch({ from: '/characters' });
  const navigate = useNavigate();
  const { character, isLoading, error } = useCharacterDetail(characterId);

  function handleClose() {
    void navigate({ to: '/characters', search });
  }

  return (
    <aside className={styles.panel} aria-label="Character details">
      <div className={styles.topBar}>
        <span className={styles.kicker}>Subject Dossier</span>
        <button className={styles.closeButton} type="button" onClick={handleClose}>
          Close
        </button>
      </div>

      {isLoading && <output className={styles.status}>Loading character details...</output>}
      {error !== null && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {character !== null && <CharacterDetails character={character} />}
    </aside>
  );
}
