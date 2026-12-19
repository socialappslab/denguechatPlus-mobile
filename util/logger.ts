import {
  logger,
  consoleTransport,
  transportFunctionType,
} from "react-native-logs";
import { File, Paths } from "expo-file-system";

// `fileAsyncTransport` from react-native-logs closes the file before the write
// finishes on SDK 58, where `FileHandle.writeBytes` is async.
const fileTransport: transportFunctionType<object> = ({ msg }) => {
  try {
    const file = new File(Paths.document, "log");
    file.writeSync(`${msg}\n`, { append: file.exists });
  } catch (error) {
    console.error(error);
  }
};

const LOG = logger.createLogger({
  transport: __DEV__ ? consoleTransport : fileTransport,
  severity: __DEV__ ? "debug" : "error",
  transportOptions: {
    colors: {
      info: "blueBright",
      warn: "yellowBright",
      error: "redBright",
    },
  },
  enabledExtensions: ["CACHE", "VISITS"],
});

const CACHE_LOG = LOG.extend("CACHE");
const VISITS_LOG = LOG.extend("VISITS");

export { CACHE_LOG, LOG, VISITS_LOG };
