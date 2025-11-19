module Api
  module V1
    class MessagesController < Api::V1::ApplicationController
      before_action :set_room

      def index
        @messages = @room.messages.order(created_at: :desc).limit(50).reverse
        render json: @messages.map { |msg|
          msg.as_json(include: { creator: { only: [:id, :name] } }).merge(body: msg.body.to_s)
        }
      end

      def create
        @message = @room.messages.create!(message_params.merge(creator: Current.user))
        render json: @message.as_json(include: { creator: { only: [:id, :name] } }).merge(body: @message.body.to_s), status: :created
      end

      private
        def set_room
          @room = Current.user.rooms.find(params[:room_id])
        end

        def message_params
          params.require(:message).permit(:body)
        end
    end
  end
end
