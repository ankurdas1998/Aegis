import validator from "validator";

export function validate(data, type) {
  switch (type) {
    case "signup": {
      if (!data.email || !validator.isEmail(data.email)) {
        return { status: "fail", message: "Invalid or missing email" };
      }
      if (!data.password || data.password.length < 6) {
        return {
          status: "fail",
          message: "Password must be at least 6 characters long",
        };
      }
      return { status: "success" };
    }

    case "login": {
      if (!data.email || !validator.isEmail(data.email)) {
        return { status: "fail", message: "Invalid or missing email" };
      }
      return { status: "success" };
    }

    case "resetPassword": {
      if (!data.password || data.password.length < 6) {
        return {
          status: "fail",
          message: "Password must be at least 6 characters long",
        };
      }
      return { status: "success" };
    }

    default:
      return { status: "fail", message: "Unknown validation type" };
  }
}
