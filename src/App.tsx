import { useState } from 'react'
import { getLocationLabel, landmarkOptions, podOptions, selectableLocations } from './data/locationOptions'
import { findDirections, formatSeconds } from './data/routeDirections'
import type { Directions } from './data/routeDirections'
import { resolveRoomId } from './data/writtenRoutes'
import './App.css'

type Location = { landmark: string; room: string }

function getLocationId(location: Location) {
  return location.landmark || resolveRoomId(location.room) || ''
}

function getLocationName(location: Location) {
  const id = getLocationId(location)
  return selectableLocations.find((landmark) => landmark.id === id)?.displayName
    || location.room.trim()
}

function unavailableMessage(
  directions: Exclude<Directions, { status: 'found' }>,
  from: { id: string; name: string },
  to: { id: string; name: string },
) {
  switch (directions.status) {
    case 'same-place':
      return 'Your starting point and destination are the same place.'
    case 'not-mapped': {
      const names = [from, to].filter(({ id }) => directions.locationIds.includes(id)).map(({ name }) => name)
      return `${names.join(' and ')} ${names.length > 1 ? "aren't" : "isn't"} on the map yet, so we can't give directions there.`
    }
    case 'no-route':
      return `We don't have directions from ${from.name} to ${to.name} yet. Routes appear here once they've been checked on foot.`
    case 'unknown-location':
      return "We couldn't find one of those rooms. Check the room number, for example W-302."
  }
}

function LocationField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: Location
  onChange: (location: Location) => void
}) {
  const [level, setLevel] = useState<'landmarks' | 'pods' | 'rooms'>('landmarks')
  const [podId, setPodId] = useState('')
  const pod = podOptions.find(({ id }) => id === podId)
  const options = level === 'landmarks' ? landmarkOptions : pod?.locations ?? []
  const selectedLocation = selectableLocations.find(({ id }) => id === value.landmark)
  const selectLocation = (locationId: string) => {
    onChange({ landmark: locationId, room: '' })
    setLevel('landmarks')
    setPodId('')
  }

  return (
    <fieldset className="field">
      <legend>{label}</legend>
      {level !== 'landmarks' && (
        <div className="location-back-links">
          <button type="button" onClick={() => setLevel(level === 'rooms' ? 'pods' : 'landmarks')}>
            ← {level === 'rooms' ? 'Back to pods' : 'Back to landmarks'}
          </button>
          {level === 'rooms' && (
            <button type="button" onClick={() => setLevel('landmarks')}>All landmarks</button>
          )}
        </div>
      )}
      <label htmlFor={`${id}-landmark`}>
        {level === 'landmarks' ? 'Choose a landmark' : level === 'pods' ? 'Choose a pod' : `${pod?.displayName} — choose a location`}
      </label>
      {level === 'rooms' && <span className={`pod-badge pod-${podId}`}>{pod?.displayName}</span>}
      <select
        id={`${id}-landmark`}
        value={level === 'landmarks' ? value.landmark : ''}
        onChange={(event) => {
          const selected = event.target.value
          if (selected === 'other') {
            setLevel('pods')
          } else if (level === 'pods' && selected) {
            setPodId(selected)
            setLevel('rooms')
          } else {
            selectLocation(selected)
          }
        }}
      >
        <option value="">{level === 'landmarks' ? 'Select a landmark' : level === 'pods' ? 'Select a pod' : 'Select a room or location'}</option>
        {level === 'pods' ? podOptions.map((option) => (
          <option key={option.id} value={option.id}>{option.displayName}</option>
        )) : options.map((location) => (
          <option key={location.id} value={location.id}>{getLocationLabel(location)}</option>
        ))}
        {level === 'landmarks' && selectedLocation && !landmarkOptions.some(({ id }) => id === selectedLocation.id) && (
          <option value={selectedLocation.id}>{getLocationLabel(selectedLocation)}</option>
        )}
        {level === 'landmarks' && <option value="other">Other</option>}
      </select>
      {level !== 'landmarks' && (
        <p className="location-hint" role="status">
          {selectedLocation ? `Currently selected: ${getLocationLabel(selectedLocation)}. ` : ''}
          {level === 'pods' ? 'Choose a pod to browse its rooms, or Other locations.' : 'Only locations recorded in this group are shown.'}
        </p>
      )}
      <span className="location-divider">or</span>
      <label htmlFor={`${id}-room`}>Enter a specific room</label>
      <input
        id={`${id}-room`}
        type="text"
        placeholder="e.g. W-302 or O-309"
        value={value.room}
        onChange={(event) => {
          onChange({ landmark: '', room: event.target.value })
          setLevel('landmarks')
          setPodId('')
        }}
        aria-describedby={`${id}-hint`}
      />
      <p className="location-hint" id={`${id}-hint`}>
        Choose a landmark, browse Other for rooms, or type a room number.
      </p>
    </fieldset>
  )
}

function App() {
  const [startingPoint, setStartingPoint] = useState<Location>({ landmark: '', room: '' })
  const [destination, setDestination] = useState<Location>({ landmark: '', room: '' })
  const [submitted, setSubmitted] = useState(false)
  const [previewProposed, setPreviewProposed] = useState(false)
  const from = getLocationName(startingPoint)
  const to = getLocationName(destination)
  const fromId = getLocationId(startingPoint)
  const toId = getLocationId(destination)
  const directions = findDirections(fromId, toId, { allowProposed: import.meta.env.DEV && previewProposed })

  // Room number with its name, plus pod and level, so walkers can match signs.
  function describePlace(id: string, fallback: string) {
    const location = selectableLocations.find((candidate) => candidate.id === id)
    if (!location) return { label: fallback, where: '' }
    const pod = 'podId' in location ? podOptions.find(({ id: podId }) => podId === location.podId)?.displayName : undefined
    const level = location.floor !== undefined ? `Level ${location.floor}` : undefined
    return { label: getLocationLabel(location), where: [pod, level].filter(Boolean).join(', ') }
  }
  const start = describePlace(fromId, from)
  const end = describePlace(toId, to)

  return (
    <main className="homepage">
      <header className="site-header">
        <a className="app-name" href="/">School Nav</a>
        <span className="prototype-label">Prototype</span>
      </header>

      <section className="intro">
        <p className="eyebrow">Find your way around</p>
        <h1>Where do you need to go?</h1>
        <p className="description">
          Choose a landmark or enter a room number for each location
          to get clear, written directions.
        </p>
      </section>

      <section className="navigation-panel" aria-labelledby="panel-title">
        <h2 id="panel-title">Plan your journey</h2>
        <p className="route-hint">
          Directions are shown for routes that have been checked on foot.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (from && to) setSubmitted(true)
          }}
        >
          {import.meta.env.DEV && (
            <label className="preview-option">
              <input type="checkbox" checked={previewProposed} onChange={(event) => {
                setPreviewProposed(event.target.checked)
                setSubmitted(false)
              }} />
              Show proposed routes (not yet checked on foot; development only)
            </label>
          )}
          <LocationField
            id="starting-point"
            label="Where are you starting?"
            value={startingPoint}
            onChange={(location) => {
              setStartingPoint(location)
              setSubmitted(false)
            }}
          />
          <LocationField
            id="destination"
            label="Where are you going?"
            value={destination}
            onChange={(location) => {
              setDestination(location)
              setSubmitted(false)
            }}
          />

          <button
            className="directions-button"
            type="submit"
            disabled={!from || !to}
          >
            Get Directions
          </button>
        </form>

        {submitted && (
          <div className="journey-summary" role="status">
            <h3>{directions.status === 'found'
              ? directions.verification === 'proposed' ? 'Suggested route (not yet checked)' : 'Your directions'
              : 'No directions yet'}</h3>
            <dl className="journey-places">
              {([['From', start], ['To', end]] as const).map(([term, place]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>
                    {place.label}
                    {place.where && <span className="place-where">{place.where}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            {directions.status === 'found' ? (
              <>
                {directions.verification === 'proposed' && (
                  <p className="route-warning">
                    These directions were worked out from the floor plan and haven't been walked yet.
                    Check the room numbers on doors as you go.
                  </p>
                )}
                <ol className="direction-steps">
                  {directions.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
                {directions.totalSeconds !== undefined && (
                  <p>
                    <strong>Total walking time:</strong> about {formatSeconds(directions.totalSeconds)}
                    {directions.usesEstimate && ' (some legs are not timed yet, so this is an estimate)'}
                  </p>
                )}
                {directions.notes && directions.notes.length > 0 && (
                  <div className="route-notes">
                    <h4>Good to know</h4>
                    <ul>
                      {directions.notes.map((note) => <li key={note}>{note}</li>)}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <p>{unavailableMessage(directions, { id: fromId, name: from }, { id: toId, name: to })}</p>
            )}
          </div>
        )}
      </section>

      <footer className="site-footer">
        <p>School Nav prototype · Routes calculated from connection data</p>
      </footer>
    </main>
  )
}

export default App
