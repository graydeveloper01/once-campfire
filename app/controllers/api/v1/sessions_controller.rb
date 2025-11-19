module Api
  module V1
    class SessionsController < Api::V1::ApplicationController
      allow_unauthenticated_access only: %i[ create ]
      rate_limit to: 10, within: 3.minutes, only: :create, with: -> { render json: { error: "Too many requests" }, status: :too_many_requests }

      def create
        if user = User.active.authenticate_by(email_address: params[:email_address], password: params[:password])
          start_new_session_for user
          render json: { user: { id: user.id, name: user.name, email_address: user.email_address } }, status: :ok
        else
          render json: { error: "Invalid email or password" }, status: :unauthorized
        end
      end

      def destroy
        remove_push_subscription
        reset_authentication
        head :no_content
      end

      private
        def remove_push_subscription
          if endpoint = params[:push_subscription_endpoint]
            Push::Subscription.destroy_by(endpoint: endpoint, user_id: Current.user.id)
          end
        end
    end
  end
end
