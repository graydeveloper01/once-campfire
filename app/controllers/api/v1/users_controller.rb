module Api
  module V1
    class UsersController < Api::V1::ApplicationController
      def show
        @user = Current.user
        render json: @user
      end

      def update
        if Current.user.update(user_params)
          render json: Current.user
        else
          render json: { errors: Current.user.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private
        def user_params
          params.require(:user).permit(:name, :email_address, :password, :password_confirmation, :bio)
        end
    end
  end
end
