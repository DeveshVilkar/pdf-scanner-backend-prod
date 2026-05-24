const { SSMClient, GetParametersCommand } = require("@aws-sdk/client-ssm");

const client = new SSMClient({
  region: "ap-south-1",
});

async function getConfig() {

  const command = new GetParametersCommand({
    Names: [
      "/production/backend/mysql/host",
      "/production/backend/mysql/port",
      "/production/backend/mysql/database",
      "/production/backend/mysql/username",
      "/production/backend/mysql/password",
      "/production/backend/cognito/user_pool_id",
      "/production/backend/cognito/client_id"
    ],
    WithDecryption: true,
  });

  const response = await client.send(command);

  const config = {};

  response.Parameters.forEach((param) => {

    const key = param.Name.split("/").pop();

    config[key] = param.Value;
  });

  return config;
}

module.exports = getConfig;
