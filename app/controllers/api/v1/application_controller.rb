module Api
  module V1
    class ApplicationController < ActionController::API
      include ActionController::Cookies
      include ActionController::RequestForgeryProtection

      include Authentication

      skip_before_action :verify_authenticity_token

      # Override request_authentication to return 401 instead of redirect
      def request_authentication
        render json: { error: "Unauthorized" }, status: :unauthorized
      end
    end
  end
end
