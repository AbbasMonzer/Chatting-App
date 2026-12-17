// A circle with the first letter of the name, and a green dot when online
function Avatar({ name, online = false, big = false }) {
  return (
    <div className={`avatar ${big ? 'avatar-big' : ''}`} aria-hidden="true">
      {/* [...name] splits by whole characters, so a group name starting with an emoji isn't cut in half */}
      {[...name][0].toUpperCase()}
      {online && <span className="avatar-dot"></span>}
    </div>
  )
}

export default Avatar
