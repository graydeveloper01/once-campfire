module Message::Broadcasts
  def broadcast_create
    broadcast_append_to room, :messages, target: [ room, :messages ]
    ActionCable.server.broadcast("unread_rooms", { roomId: room.id })
    RoomChannel.broadcast_to(room, self.as_json(include: { creator: { only: [:id, :name] } }).merge(body: self.body.to_s))
  end
end
