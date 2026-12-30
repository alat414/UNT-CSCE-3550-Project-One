/* *************************************************
*  Name: Gustavo Alatriste
*  Assignment: JWKS Server - Project One
*  Purpose: Basic RESTful JWKS server implementation
*           providing public keys for JWTs verification
************************************************* */

require('dotenv').config()

const express = require('express');
const app = express();
const port = 8080;
const jwt = require('jsonwebtoken')
const keyStorage = require('./keyStorage');

app.use(express.json())

/* *************************************************
* Creating a pair of posts, consisting of
* a username and a title.
*
* @param sq1 : na
* @param sq2 : na
* @return : na
* @exception : na
* @note : na
* ************************************************* */
const posts = 
[
    {
        username: 'Nanna',
        title: 'lead singer'
    },
    {
        username: 'Raggi',
        title: 'lead singer two'
    }

]

/* *************************************************
* This function returns the username returned 
* after undergoing authentication. 
*
* @param sq1 : Rest call for 'post'
* @param sq2 : request/response calls
* @return : na
* @exception : na
* @note : na
* ************************************************* */
app.get('/posts', authenticateToken, (req, res) => 
{
    res.json(posts.filter(post => post.username === req.user.name));

});

/* *************************************************
* The function passes the given username into a 
* variable; also creates the access token with a timed 
* expiration frame consisting of undefined string. 
* 
* @param sq1 : Rest call for 'login'
* @param sq2 : request/response calls
* @return : na
* @exception : na
* @note : na
* ************************************************* */
app.post('/login', (req, res) => 
{
    const username = req.body.username
    const user = { name: username }

    const accessToken = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '15s'})
    res.json({ accessToken: accessToken});

});

/* *************************************************
* Process for authenticating the provided token
* including decoding the provided token, and 
* creating a key ID (kid) and verifying its
* status. 
*
* @param sq1 : request, respond, next calls
* @param sq2 : na
* @return : na
* @exception : na
* @note : na
* ************************************************* */
function authenticateToken(req, res, next)
{
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token == null) return res.sendStatus(401);

    const decodedHeader = jwt.decode(token, { complete: true });

    if (!decodedHeader || !decodedHeader.header || !decodedHeader.header.kid)
    {
        return res.status(401).json({ error: 'No key ID in token' });
    }

    const keyID = decodedHeader.header.kid;

    const signingKey = keyStorage.getKey(keyID);

    if(!signingKey)
    {
        return res.status(401).json
        ({
            error: 'Key invalid',
            message: 'Token was signed with invalid key, retry.'
        });
    }

    jwt.verify(token, signingKey, (err, user) => 
    {
        if (err)
        {
            if (err.name === 'TokenExpiredError')
            {
                return res.status(403).json({ error: 'Token Expired'});
            }
            return res.status(403).json({ error: 'Invalid Token'});

        } 
        
        console.log(`Token is verified for user: ${user.name}`);
        req.user = user;
        next();
    });

}

/* *************************************************
* Exportation of functions to other .js files.

* @param sq1 : na
* @param sq2 : na
* @return : na
* @exception : na
* @note : na
* ************************************************* */
module.exports = 
{
    app, 
    authenticateToken,
    posts
}