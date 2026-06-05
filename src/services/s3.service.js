const {
    PutObjectCommand,
    GetObjectCommand
} = require('@aws-sdk/client-s3');

const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const s3Client = require('../config/s3');

const BUCKET = process.env.S3_BUCKET;

exports.uploadPdf = async (fileBuffer, fileName, mimeType) => {

    const key = `shipping-bills-storage/${Date.now()}-${fileName}`;

    const command = new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: fileBuffer,
        ContentType: mimeType
    });

    await s3Client.send(command);

    return key;
};

exports.getPdfUrl = async (key) => {

    const command = new GetObjectCommand({
        Bucket: BUCKET,
        Key: key
    });

    const signedUrl = await getSignedUrl(
        s3Client,
        command,
        { expiresIn: 3600 }
    );

    return signedUrl;
};