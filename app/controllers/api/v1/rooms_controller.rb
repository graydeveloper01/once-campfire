module Api
  module V1
    class RoomsController < Api::V1::ApplicationController
      before_action :set_room, only: %i[ show ]

      def index
        @rooms = Current.user.rooms
        render json: @rooms
      end

      def show
        render json: @room
      end

      private
        def set_room
          @room = Current.user.rooms.find(params[:id])
        end
    end
  end
end
