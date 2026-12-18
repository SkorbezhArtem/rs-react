import { useNavigate, useParams, useSearch } from '@tanstack/react-router';

import type { Character } from '../../api/rickAndMorty';
import { useCharacterDetail } from '../../hooks/useCharacterDetail';

function CharacterDetails({ character }: { character: Character }) {
  return (
    <>
      <img src={character.image} alt={character.name} width={128} height={128} />
      <h2>{character.name}</h2>

      <dl>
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
    <aside aria-label="Character details">
      <button type="button" onClick={handleClose}>
        Close
      </button>

      {isLoading && <output>Loading character details...</output>}
      {error !== null && <p role="alert">{error}</p>}
      {character !== null && <CharacterDetails character={character} />}
    </aside>
  );
}
