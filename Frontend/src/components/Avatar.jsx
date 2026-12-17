// A circle with the first letter of the name, and a green dot when online
function Avatar({ name, online = false }) {
  return (
    <div className="avatar" aria-hidden="true">
      {name[0].toUpperCase()}
      {online && <span className="avatar-dot"></span>}
    </div>
  )
}

export default Avatar
